const { Router } = require('express');
const { getBin, saveRequest } = require('../db');
const { broadcast } = require('../sse');

const router = Router();

// Capture ALL HTTP methods on /w/:id and /w/:id/subpath
router.all('/w/:id', handleWebhook);
router.all('/w/:id/*subpath', handleWebhook);

function handleWebhook(req, res) {
  const bin = getBin(req.params.id);
  if (!bin) {
    return res.status(404).json({ error: 'Bin not found' });
  }

  // Extract sub-path after /w/:id/ (Express 5 returns array for wildcards)
  const rawSubpath = req.params.subpath;
  const subPath = Array.isArray(rawSubpath) ? rawSubpath.join('/') : (rawSubpath || null);

  const data = {
    bin_id: bin.id,
    method: req.method,
    path: subPath,
    headers: JSON.stringify(req.headers),
    query: JSON.stringify(req.query),
    body: typeof req.body === 'string' ? req.body : (req.body ? JSON.stringify(req.body) : null),
    content_type: req.headers['content-type'] || null,
    ip: req.ip,
    size: req.body ? Buffer.byteLength(typeof req.body === 'string' ? req.body : JSON.stringify(req.body), 'utf8') : 0,
    created_at: Math.floor(Date.now() / 1000),
  };

  const saved = saveRequest(data);

  // Broadcast to SSE clients
  broadcast(bin.id, saved);

  res.status(200).send('OK');
}

module.exports = router;
