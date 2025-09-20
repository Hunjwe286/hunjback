const mongoose = require('mongoose');

const applicationSchema = mongoose.Schema({
    job: {
        type: mongoose.Schema.ObjectId,
        ref: 'Job',
        required: true
    },
    applicant: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'reviewed', 'interview', 'rejected', 'accepted', 'withdrawn'],
        default: 'pending'
    },
    // Step 1: Personal Details
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    idNumber: { type: String, required: true },
    passportNumber: { type: String }, // Optional
    passportExpiryDate: { type: Date }, // Optional

    // Step 2: Upload Documents (store paths to uploaded files)
    passportPhoto: { type: String }, // Path to file (legacy)
    idFront: { type: String },
    idBack: { type: String },
    passportCopy: { type: String },
    goodConductCertificate: { type: String },
    resume: { type: String },
    // New: array-based storage for uploads (preferred)
    passportPhotoFiles: [
        {
            url: { type: String },
            publicId: { type: String },
            filename: { type: String },
            mime: { type: String },
            size: { type: Number },
            uploadedAt: { type: Date, default: Date.now },
            uploader: { type: mongoose.Schema.ObjectId, ref: 'User' },
            tag: { type: String }
        }
    ],
    idFrontFiles: [
        {
            url: { type: String },
            publicId: { type: String },
            filename: { type: String },
            mime: { type: String },
            size: { type: Number },
            uploadedAt: { type: Date, default: Date.now },
            uploader: { type: mongoose.Schema.ObjectId, ref: 'User' }
        }
    ],
    idBackFiles: [
        { url: String, publicId: String, filename: String, mime: String, size: Number, uploadedAt: { type: Date, default: Date.now }, uploader: { type: mongoose.Schema.ObjectId, ref: 'User' } }
    ],
    passportCopyFiles: [
        { url: String, publicId: String, filename: String, mime: String, size: Number, uploadedAt: { type: Date, default: Date.now }, uploader: { type: mongoose.Schema.ObjectId, ref: 'User' } }
    ],
    goodConductCertificateFiles: [
        { url: String, publicId: String, filename: String, mime: String, size: Number, uploadedAt: { type: Date, default: Date.now }, uploader: { type: mongoose.Schema.ObjectId, ref: 'User' } }
    ],
    resumeFiles: [
        { url: String, publicId: String, filename: String, mime: String, size: Number, uploadedAt: { type: Date, default: Date.now }, uploader: { type: mongoose.Schema.ObjectId, ref: 'User' }, tag: String }
    ],
    
    adminNotes: { type: String }, // For admin to add notes
    
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Application', applicationSchema);
