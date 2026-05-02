import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import templateRoutes from './routes/templates.js';
import apiRoutes from './routes/api.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Routes
app.use('/api/templates', templateRoutes);
app.use('/api/generate', apiRoutes);
app.use('/api', apiRoutes); // Also mount at /api for /task/:taskId endpoint

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('[Server Error]', err.stack);
    res.status(500).json({
        success: false,
        status: 'error',
        error: err.message || 'Internal Server Error'
    });
});

process.on('uncaughtException', (err) => {
    console.error('[Uncaught Exception]', err);
    // Keep running if possible, but ideally we should restart. 
    // For dev debugging, logging is key.
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('[Unhandled Rejection]', reason);
});

app.listen(PORT, () => {
    console.log(`🚀 PletorAI Server running on http://localhost:${PORT}`);
});
