const asyncHandler = require('express-async-handler');
const Job = require('../models/Job');

// @desc    Get all jobs (with optional pagination)
// @route   GET /api/jobs
// @access  Public
const getJobs = asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const total = await Job.countDocuments();
    const jobs = await Job.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({ data: jobs, page, totalPages, total });
});

// @desc    Get single job by ID
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = asyncHandler(async (req, res) => {
    const job = await Job.findById(req.params.id);

    if (job) {
        res.status(200).json(job);
    } else {
        res.status(404);
        throw new Error('Job not found');
    }
});

module.exports = {
    getJobs,
    getJobById,
};