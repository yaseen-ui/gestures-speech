/**
 * Gesture ↔ Speech POC Server
 * Express server serving static frontend files.
 * No database. All processing happens client-side.
 */

require('dotenv').config();

const path = require('path');
const express = require('express');
const { logger } = require('./src/utils/logger');
const { PORT, NODE_ENV } = require('./src/config/constants');

const app = express();

// Middleware: JSON body parsing (future-proofing)
app.use(express.json());

// Static files served from /public
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', env: NODE_ENV });
});

// Root → index.html (handled by static, but explicit fallback)
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 handler
app.use((_req, res) => {
  res.status(404).send('Not Found');
});

// Error handler
app.use((err, _req, res, _next) => {
  logger.error('Server error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`🚀 Server running at http://localhost:${PORT} (${NODE_ENV})`);
});
