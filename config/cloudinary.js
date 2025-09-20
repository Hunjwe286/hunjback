let cloudinary;
try {
  cloudinary = require('cloudinary').v2;
} catch (err) {
  // If cloudinary is not installed locally, export a safe no-op stub so dev servers don't crash.
  // In production you should install the `cloudinary` package and set the CLOUDINARY_* env vars.
  console.warn('Warning: cloudinary package not found. File uploads to Cloudinary will be disabled. Install `cloudinary` for full functionality.');
  const stub = {
    uploader: {
      upload: async (pathOrBuffer, opts) => ({ secure_url: 'http://example.test/fake.jpg', public_id: 'test/fake' }),
      upload_stream: (opts, cb) => {
        const { Writable } = require('stream');
        const ws = new Writable({ write(chunk, enc, next) { next(); } });
        process.nextTick(() => cb(null, { secure_url: 'http://example.test/fake.jpg', public_id: 'test/fake' }));
        return ws;
      },
      destroy: async (publicId) => ({ result: 'not_found' })
    }
  };
  module.exports = stub;
  // done — stub exported for dev/test convenience
}

if (cloudinary) {
  // Configure from env vars. In production, these must be present.
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || (process.env.CLOUDINARY_URL && extractCloudName(process.env.CLOUDINARY_URL)),
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  function extractCloudName(url) {
    try {
      // CLOUDINARY_URL example: cloudinary://api_key:api_secret@cloud_name
      const matched = url.match(/@([\w-]+)/);
      return matched ? matched[1] : undefined;
    } catch (e) {
      return undefined;
    }
  }

  if (process.env.NODE_ENV === 'production') {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      throw new Error('Cloudinary credentials are required in production (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)');
    }
  }

  module.exports = cloudinary;
}
