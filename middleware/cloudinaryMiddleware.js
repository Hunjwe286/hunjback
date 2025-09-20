const cloudinary = require('../config/cloudinary');
const fs = require('fs');
let streamifier;
try {
  streamifier = require('streamifier');
} catch (e) {
  // fallback: implement minimal createReadStream from buffer using PassThrough
  const { PassThrough } = require('stream');
  streamifier = {
    createReadStream: (buffer) => {
      const stream = new PassThrough();
      stream.end(buffer);
      return stream;
    }
  };
}

/**
 * Upload a single file (from Multer) to Cloudinary.
 * Supports memoryStorage (file.buffer) and disk path (file.path).
 * Attaches cloudinaryUrl and public_id to the file object.
 */
async function uploadFileToCloudinary(file, options = {}) {
  if (!file) return null;

  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER || options.folder;

  if (file.buffer) {
    // Upload from buffer using upload_stream
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream({ folder }, (error, result) => {
        if (error) return reject(error);
        resolve(result);
      });
      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  if (file.path) {
    // Upload from disk path
    return cloudinary.uploader.upload(file.path, { folder });
  }

  throw new Error('Unsupported file object for Cloudinary upload');
}

/**
 * Middleware: take req.file or req.files (from Multer), upload to Cloudinary,
 * attach cloudinaryUrl and public_id, and remove local files when applicable.
 */
async function uploadToCloudinaryMiddleware(req, res, next) {
  try {
    if (req.file) {
      const result = await uploadFileToCloudinary(req.file);
      if (result) {
        req.file.cloudinaryUrl = result.secure_url || result.url;
        req.file.public_id = result.public_id;
      }

      // remove local file if present
      if (req.file.path) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.warn('Failed to remove temp upload:', err.message);
        });
      }
    }

    if (req.files) {
      // req.files can be an object (fields) or array
      if (Array.isArray(req.files)) {
        for (const f of req.files) {
          const result = await uploadFileToCloudinary(f);
          if (result) {
            f.cloudinaryUrl = result.secure_url || result.url;
            f.public_id = result.public_id;
          }
          if (f.path) {
            fs.unlink(f.path, (err) => {
              if (err) console.warn('Failed to remove temp upload:', err.message);
            });
          }
        }
      } else {
        // object with field names -> arrays
        for (const key of Object.keys(req.files)) {
          const arr = req.files[key];
          for (const f of arr) {
            const result = await uploadFileToCloudinary(f);
            if (result) {
              f.cloudinaryUrl = result.secure_url || result.url;
              f.public_id = result.public_id;
            }
            if (f.path) {
              fs.unlink(f.path, (err) => {
                if (err) console.warn('Failed to remove temp upload:', err.message);
              });
            }
          }
        }
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = uploadToCloudinaryMiddleware;
