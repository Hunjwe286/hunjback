const asyncHandler = require('express-async-handler');
const Application = require('../models/Application');
const Job = require('../models/Job');
const User = require('../models/User');

// @desc    Submit a new job application
// @route   POST /api/applications/:jobId
// @access  Private (Job Seeker)
const submitApplication = asyncHandler(async (req, res) => {
    const { jobId } = req.params;
    const {
        firstName, lastName, email, phoneNumber, idNumber,
        passportNumber, passportExpiryDate
    } = req.body;

    // Ensure user is a job seeker
    if (req.user.role !== 'job_seeker') {
        res.status(403);
        throw new Error('Only job seekers can submit applications');
    }

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
        res.status(404);
        throw new Error('Job not found');
    }

    // Check if application already exists for this user and job
    const existingApplication = await Application.findOne({
        job: jobId,
        applicant: req.user.id
    });
    if (existingApplication) {
        res.status(400);
        throw new Error('You have already applied for this job');
    }

    // Handle file uploads from Multer. When using upload.fields(), Multer populates req.files
    // as an object keyed by fieldname where each value is an array of files.
    const uploadedFiles = {};
    if (req.files && typeof req.files === 'object') {
        // req.files may be like: { passportPhoto: [file], resume: [file], ... }
        Object.keys(req.files).forEach((field) => {
            const filesForField = req.files[field];
            if (Array.isArray(filesForField) && filesForField.length > 0) {
                const f = filesForField[0];
                // Legacy single-string assignment
                uploadedFiles[field] = f.cloudinaryUrl || `/uploads/${f.filename}`;

                // New array-based storage: push a standardized file object into the appropriate array
                const fileObj = {
                    url: f.cloudinaryUrl || `/uploads/${f.filename}`,
                    publicId: f.public_id || null,
                    filename: f.originalname || f.filename,
                    mime: f.mimetype,
                    size: f.size || null,
                    uploadedAt: new Date(),
                    uploader: req.user ? req.user.id : null,
                    tag: field
                };

                // Map incoming field names to new array fields
                const mapping = {
                    passportPhoto: 'passportPhotoFiles',
                    idFront: 'idFrontFiles',
                    idBack: 'idBackFiles',
                    passportCopy: 'passportCopyFiles',
                    goodConductCertificate: 'goodConductCertificateFiles',
                    resume: 'resumeFiles'
                };
                const arrField = mapping[field];
                if (arrField) {
                    // attach to uploadedFiles so we can spread into create
                    uploadedFiles[arrField] = [fileObj];
                }
            }
        });
    }

    const application = await Application.create({
        job: jobId,
        applicant: req.user.id,
        firstName, lastName, email, phoneNumber, idNumber,
        passportNumber: passportNumber || null,
        passportExpiryDate: passportExpiryDate || null,
    ...uploadedFiles, // Spread uploaded file paths and new arrays
        status: 'pending'
    });

    if (application) {
        res.status(201).json(application);
    } else {
        res.status(400);
        throw new Error('Could not submit application');
    }
});

// @desc    Get all applications for the current job seeker
// @route   GET /api/applications/my-applications
// @access  Private (Job Seeker)
const getMyApplications = asyncHandler(async (req, res) => {
    if (req.user.role !== 'job_seeker') {
        res.status(403);
        throw new Error('Only job seekers can view their applications');
    }

    const applications = await Application.find({ applicant: req.user.id }).populate('job', 'title company location');

    res.status(200).json(applications);
});

// @desc    Get a single application by ID
// @route   GET /api/applications/:id
// @access  Private (Job Seeker - own application) or Admin (any application)
const getApplicationById = asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.id).populate('job', 'title company location').populate('applicant', 'email');

    if (!application) {
        res.status(404);
        throw new Error('Application not found');
    }

    // Only allow applicant or admin to view
    if (req.user.role === 'admin' || application.applicant.toString() === req.user.id.toString()) {
        res.status(200).json(application);
    } else {
        res.status(403);
        throw new Error('Not authorized to view this application');
    }
});


module.exports = {
    submitApplication,
    getMyApplications,
    getApplicationById,
};
// @desc    Update application status (Admin only)