const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const cors = require('cors');
const path = require('path'); // Required for serving static files if needed, and for __dirname

// Load env vars
dotenv.config();

// NOTE: Do NOT call connectDB() here so tests can control DB lifecycle using
// an in-memory server. connectDB will be called only when running the server directly.

const app = express();

// CORS setup
const corsOptions = {
    origin: process.env.CLIENT_URL || 'http://localhost:3000', // Allow requests from your client URL
    credentials: true,
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Serve uploaded files (documents, photos)
// This makes the 'uploads' directory accessible publicly
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));

// Global error handler (keeps pattern: controllers set res.status(code); throw new Error(msg))
app.use((err, req, res, next) => {
    const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
    res.status(statusCode);
    const payload = {
        message: err.message || 'Server Error',
    };
    if (process.env.NODE_ENV === 'development') {
        payload.stack = err.stack;
    }
    res.json(payload);
});

const PORT = process.env.PORT || 5000;

// Start server only if this file is run directly (so tests can import the app)
if (require.main === module) {
    // Connect DB then start listening when running server directly
    connectDB().then(() => {
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    }).catch(err => {
        console.error('Failed to connect to DB:', err.message);
        process.exit(1);
    });
}

module.exports = app;