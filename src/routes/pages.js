const { Router } = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { createBin, getBin, getRequests } = require('../db');
const { subscribe } = require('../sse');

const router = Router();

// Landing page
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Create new bin
router.post('/api/bins', (req, res) => {
  const id = uuidv4();
  const bin = createBin(id);
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.get('host');
  res.json({
    id: bin.id,
    url: `${protocol}://${host}/w/${bin.id}`,
    inspect: `${protocol}://${host}/b/${bin.id}`,
  });
});

// Bin dashboard page
router.get('/b/:id', (req, res) => {
  const bin = getBin(req.params.id);
  if (!bin) {
    return res.status(404).send('Bin not found');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'bin.html'));
});

// Get requests for a bin
router.get('/api/bins/:id/requests', (req, res) => {
  const bin = getBin(req.params.id);
  if (!bin) {
    return res.status(404).json({ error: 'Bin not found' });
  }
  const requests = getRequests(bin.id);
  res.json({ bin, requests });
});

// SSE stream for a bin
router.get('/api/bins/:id/stream', (req, res) => {
  const bin = getBin(req.params.id);
  if (!bin) {
    return res.status(404).json({ error: 'Bin not found' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.flushHeaders();

  // Send initial ping
  res.write('data: {"type":"connected"}\n\n');

  subscribe(bin.id, res);
});

module.exports = router;
