// Extract bin ID from URL path: /b/{id}
const binId = window.location.pathname.split('/b/')[1];
if (!binId) window.location.href = '/';

const webhookUrl = `${window.location.origin}/w/${binId}`;
const requestsList = document.getElementById('requests-list');
const emptyState = document.getElementById('empty-state');
const requestCount = document.getElementById('request-count');
const statusEl = document.getElementById('status');
let count = 0;

// Set webhook URL display and example curl
document.getElementById('webhook-url').textContent = webhookUrl;
document.getElementById('example-curl').textContent =
  `curl -X POST ${webhookUrl} \\\n  -H "Content-Type: application/json" \\\n  -d '{"event":"test","data":"hello"}'`;

// Copy button
document.getElementById('copy-btn').addEventListener('click', () => {
  navigator.clipboard.writeText(webhookUrl).then(() => {
    const btn = document.getElementById('copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
  });
});

// Load existing requests
async function loadRequests() {
  try {
    const res = await fetch(`/api/bins/${binId}/requests`);
    const data = await res.json();
    data.requests.forEach(req => addRequestCard(req, false));
    count = data.requests.length;
    requestCount.textContent = count;
    updateEmptyState();
  } catch (err) {
    console.error('Failed to load requests:', err);
  }
}

// SSE connection
function connectSSE() {
  const evtSource = new EventSource(`/api/bins/${binId}/stream`);

  evtSource.onopen = () => {
    setStatus('connected');
  };

  evtSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'connected') return;

    addRequestCard(data, true);
    count++;
    requestCount.textContent = count;
    updateEmptyState();
  };

  evtSource.onerror = () => {
    setStatus('disconnected');
    evtSource.close();
    // Reconnect after 3 seconds
    setTimeout(connectSSE, 3000);
  };
}

function setStatus(state) {
  statusEl.className = `status status-${state}`;
  statusEl.textContent = state;
}

function updateEmptyState() {
  emptyState.style.display = count > 0 ? 'none' : 'block';
}

function addRequestCard(req, isNew) {
  const card = document.createElement('div');
  card.className = `request-card${isNew ? ' new' : ''}`;

  const time = new Date(req.created_at * 1000);
  const timeStr = time.toLocaleTimeString();
  const sizeStr = formatBytes(req.size || 0);
  const methodClass = `method-${req.method}`;

  let headers = {};
  try { headers = JSON.parse(req.headers); } catch {}
  let query = {};
  try { query = JSON.parse(req.query); } catch {}

  const hasQuery = Object.keys(query).length > 0;
  const hasBody = req.body && req.body.length > 0;

  // Try to format body as JSON
  let formattedBody = req.body || '';
  try {
    const parsed = JSON.parse(formattedBody);
    formattedBody = JSON.stringify(parsed, null, 2);
  } catch {}

  const pathDisplay = req.path ? `/${req.path}` : '/';

  card.innerHTML = `
    <div class="request-summary">
      <span class="method-badge ${methodClass}">${req.method}</span>
      <span class="request-path">${pathDisplay}</span>
      <span class="request-size">${sizeStr}</span>
      <span class="request-time">${timeStr}</span>
    </div>
    <div class="request-details">
      <div class="detail-section">
        <h4>Headers</h4>
        <pre>${formatHeaders(headers)}</pre>
      </div>
      ${hasQuery ? `
      <div class="detail-section">
        <h4>Query Parameters</h4>
        <pre>${JSON.stringify(query, null, 2)}</pre>
      </div>` : ''}
      ${hasBody ? `
      <div class="detail-section">
        <h4>Body</h4>
        <pre>${escapeHtml(formattedBody)}</pre>
      </div>` : ''}
    </div>
  `;

  // Toggle details on click
  const summary = card.querySelector('.request-summary');
  const details = card.querySelector('.request-details');
  summary.addEventListener('click', () => {
    details.classList.toggle('open');
  });

  // Insert at top (newest first)
  requestsList.prepend(card);
}

function formatHeaders(headers) {
  return Object.entries(headers)
    .map(([k, v]) => `${escapeHtml(k)}: ${escapeHtml(v)}`)
    .join('\n');
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Initialize
loadRequests();
connectSSE();
