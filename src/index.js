const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { startCleanup } = require('./cleanup');
const pagesRouter = require('./routes/pages');
const webhookRouter = require('./routes/webhook');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Trust proxy (Railway, nginx, etc.)
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  contentSecurityPolicy: false, // Allow inline scripts in our HTML
}));

// CORS for webhook routes (webhooks come from anywhere)
app.use('/w', cors());

// Body parsing - raw text for webhook capture, JSON for API
app.use('/w', express.text({ type: '*/*', limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));

// Rate limiting for bin creation
const createBinLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 bins per IP per hour
  message: { error: 'Too many bins created. Try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/bins', (req, res, next) => {
  if (req.method === 'POST') return createBinLimiter(req, res, next);
  next();
});

// Rate limiting for webhooks
const webhookLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute per IP
  message: 'Too many requests',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/w', webhookLimiter);

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use(pagesRouter);
app.use(webhookRouter);

// Start cleanup job
startCleanup();

// Start server
app.listen(PORT, HOST, () => {
  console.log(`hookbin running at http://${HOST}:${PORT}`);
});
