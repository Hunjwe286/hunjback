const asyncHandler = require('express-async-handler');
const Job = require('../models/Job');
const User = require('../models/User'); // Still imported, not directly used in these specific functions
const Application = require('../models/Application'); // Still imported, not directly used in these specific functions
const ContactMessage = require('../models/ContactMessage'); // NEW: Import ContactMessage model
const cloudinary = require('../config/cloudinary'); // NEW: Import Cloudinary config
// The 'path' and 'fs' modules are no longer directly needed in this controller
// as file operations are handled by Multer (temp storage) and Cloudinary.
// const path = require('path');
// const fs = require('fs');


// @desc    Create a new job posting
// @route   POST /api/admin/jobs
// @access  Private (Admin)
const createJob = asyncHandler(async (req, res) => {
    const { title, company, location, description, requirements, salary, applicationDeadline } = req.body;
    // Cloudinary URL is attached to req.file by uploadToCloudinary middleware
    const posterCloudinaryUrl = req.file ? req.file.cloudinaryUrl : null;
    const posterPublicId = req.file ? req.file.public_id : null;

    if (!title || !company || !location || !description || !requirements || !applicationDeadline) {
        res.status(400);
        throw new Error('Please fill all required job fields');
    }

    const job = await Job.create({
        title, company, location, description, requirements, salary, applicationDeadline,
        poster: posterCloudinaryUrl, // Save the Cloudinary URL
        posterPublicId: posterPublicId,
        postedBy: req.user.id
    });

    res.status(201).json(job);
});

// @desc    Update a job posting
// @route   PUT /api/admin/jobs/:id
// @access  Private (Admin)
const updateJob = asyncHandler(async (req, res) => {
    const { title, company, location, description, requirements, salary, applicationDeadline } = req.body;
    const job = await Job.findById(req.params.id);
    const newPosterCloudinaryUrl = req.file ? req.file.cloudinaryUrl : null;
    const newPosterPublicId = req.file ? req.file.public_id : null;

    if (!job) {
        res.status(404);
        throw new Error('Job not found'); // Corrected typo from previous
    }

    // If a new poster is uploaded, update the path and delete old one from Cloudinary
    if (newPosterCloudinaryUrl) {
        if (job.posterPublicId) { // If there's an existing poster public_id
            try {
                await cloudinary.uploader.destroy(job.posterPublicId);
                console.log(`Deleted old Cloudinary poster by public_id: ${job.posterPublicId}`);
            } catch (cloudinaryErr) {
                console.warn(`Failed to delete old Cloudinary asset for job ${job._id}:`, cloudinaryErr.message);
            }
        }
        job.poster = newPosterCloudinaryUrl; // Update with new Cloudinary URL
        job.posterPublicId = newPosterPublicId;
    }

    job.title = title || job.title;
    job.company = company || job.company;
    job.location = location || job.location;
    job.description = description || job.description;
    job.requirements = requirements || job.requirements;
    job.salary = salary || job.salary;
    job.applicationDeadline = applicationDeadline || job.applicationDeadline;

    const updatedJob = await job.save();
    res.status(200).json(updatedJob);
});

// @desc    Delete a job posting
// @route   DELETE /api/admin/jobs/:id
// @access  Private (Admin)
const deleteJob = asyncHandler(async (req, res) => {
    const job = await Job.findById(req.params.id);

    if (!job) {
        res.status(404);
        throw new Error('Job not found');
    }
    // Delete associated poster from Cloudinary
        try {
            if (job.posterPublicId) {
                await cloudinary.uploader.destroy(job.posterPublicId);
                console.log(`Deleted Cloudinary asset on job delete: ${job.posterPublicId}`);
            }
        } catch (cloudinaryErr) {
            console.warn(`Failed to delete Cloudinary asset for job ${job._id} during deletion:`, cloudinaryErr.message);
        }
    
    await job.deleteOne();
    res.status(200).json({ message: 'Job removed' });
});


// @desc    Get all job applications (paginated + optional status filter)
// @route   GET /api/admin/applications
// @access  Private (Admin)
const getAllApplications = asyncHandler(async (req, res) => {
    // Pagination
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 100); // cap limit to 100
    const skip = (page - 1) * limit;

    // Optional filters
    const filter = {};
    if (req.query.status) {
        filter.status = req.query.status;
    }
    if (req.query.jobId) {
        filter.job = req.query.jobId;
    }

    const total = await Application.countDocuments(filter);
    const applications = await Application.find(filter)
        .populate('job', 'title company location')
        .populate('applicant', 'email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

    const totalPages = Math.ceil(total / limit);
    res.status(200).json({ data: applications, page, totalPages, total }); // Return paginated object for frontend parsing
});

// @desc    Get a specific job application by ID
// @route   GET /api/admin/applications/:id
// @access  Private (Admin)
const getApplicationDetail = asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.id)
        .populate('job', 'title company location')
        .populate('applicant', 'email firstName lastName');

    if (!application) {
        res.status(404);
        throw new Error('Application not found');
    }
    res.status(200).json(application);
});


// @desc    Update application status
// @route   PUT /api/admin/applications/:id/status
// @access  Private (Admin)
const updateApplicationStatus = asyncHandler(async (req, res) => {
    const { status, adminNotes } = req.body;

    const application = await Application.findById(req.params.id);

    if (!application) {
        res.status(404);
        throw new Error('Application not found');
    }

    application.status = status || application.status;
    application.adminNotes = adminNotes || application.adminNotes;

    const updatedApplication = await application.save();
    res.status(200).json(updatedApplication);
});

// @desc    Download an uploaded document (redirect to Cloudinary URL)
// @route   GET /api/admin/applications/:id/download/:documentType
// @access  Private (Admin)
const downloadDocument = asyncHandler(async (req, res) => {
    const { id, documentType } = req.params;

    const application = await Application.findById(id);
    if (!application) {
        res.status(404);
        throw new Error('Application not found');
    }

    // Support both new array fields (e.g., resumeFiles) and legacy single-string fields (e.g., resume)
    const index = Number(req.query.index || 0);

    // Candidate array field name mapping
    const arrayFieldMap = {
        passportPhoto: 'passportPhotoFiles',
        idFront: 'idFrontFiles',
        idBack: 'idBackFiles',
        passportCopy: 'passportCopyFiles',
        goodConductCertificate: 'goodConductCertificateFiles',
        resume: 'resumeFiles'
    };

    const arrField = arrayFieldMap[documentType];
    let chosenUrl = null;

    if (arrField && Array.isArray(application[arrField]) && application[arrField].length > 0) {
        const item = application[arrField][Math.max(0, Math.min(index, application[arrField].length - 1))];
        chosenUrl = item && item.url;
    }

    // Fallback to legacy single string field
    if (!chosenUrl) {
        chosenUrl = application[documentType] || null;
    }

    if (!chosenUrl) {
        res.status(404);
        throw new Error('Document not found for this type');
    }

    // Redirect to the URL (Cloudinary URL or local /uploads path)
    res.redirect(chosenUrl);
});


// --- Contact Message Management (Admin only) ---
// @desc    Get all contact messages
// @route   GET /api/contact/admin/contact-messages
// @access  Private (Admin)
const getContactMessages = asyncHandler(async (req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.status(200).json(messages);
});

// @desc    Mark a contact message as read/unread
// @route   PUT /api/contact/admin/contact-messages/:id/read
// @access  Private (Admin)
const updateContactMessageReadStatus = asyncHandler(async (req, res) => {
    const { read } = req.body; // Expects { read: true/false }

    const message = await ContactMessage.findById(req.params.id);
    if (!message) {
        res.status(404);
        throw new Error('Contact message not found');
    }

    message.read = read !== undefined ? read : !message.read; // Toggle or set
    await message.save();
    res.status(200).json({ success: true, data: message });
});


module.exports = {
    createJob,
    updateJob,
    deleteJob,
    getAllApplications,
    getApplicationDetail,
    updateApplicationStatus,
    downloadDocument,
    // NEW: Export contact message functions
    getContactMessages,
    updateContactMessageReadStatus
};