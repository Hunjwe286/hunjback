const express = require('express');
const { submitApplication, getMyApplications, getApplicationById } = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware'); // Multer middleware
const uploadToCloudinary = require('../middleware/cloudinaryMiddleware');
const router = express.Router();

// Fields for file uploads in the multi-step form
const uploadFields = [
    { name: 'passportPhoto', maxCount: 1 },
    { name: 'idFront', maxCount: 1 },
    { name: 'idBack', maxCount: 1 },
    { name: 'passportCopy', maxCount: 1 },
    { name: 'goodConductCertificate', maxCount: 1 },
    { name: 'resume', maxCount: 1 }
];

router.post('/:jobId', protect, upload.fields(uploadFields), uploadToCloudinary, submitApplication);
router.get('/my-applications', protect, getMyApplications);
router.get('/:id', protect, getApplicationById); // Accessible by applicant or admin

module.exports = router;