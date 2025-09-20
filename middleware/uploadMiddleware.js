const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// If CLOUDINARY_UPLOAD is truthy, prefer memoryStorage so we can stream to Cloudinary
const useCloudinary = !!(process.env.CLOUDINARY_UPLOAD === 'true' || process.env.CLOUDINARY_UPLOAD === '1');

const diskStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const base = path.basename(file.originalname, ext).replace(/\s+/g, '-');
        cb(null, `${base}-${Date.now()}${ext}`);
    }
});

const memoryStorage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    // Accept images and PDFs for resumes/posters
    const allowed = /\.jpeg|\.jpg|\.png|\.pdf/;
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.test(ext)) {
        cb(null, true);
    } else {
        cb(new Error('Only images and pdfs are allowed'));
    }
};

const storage = useCloudinary ? memoryStorage : diskStorage;

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = {
    upload,
    useCloudinary,
    uploadsDir,
};