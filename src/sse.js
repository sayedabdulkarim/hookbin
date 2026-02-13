// SSE connection manager
// Maps binId → Set of response objects
const clients = new Map();

function subscribe(binId, res) {
  if (!clients.has(binId)) {
    clients.set(binId, new Set());
  }
  clients.get(binId).add(res);

  // Remove client on disconnect
  res.on('close', () => {
    unsubscribe(binId, res);
  });
}

function unsubscribe(binId, res) {
  const binClients = clients.get(binId);
  if (binClients) {
    binClients.delete(res);
    if (binClients.size === 0) {
      clients.delete(binId);
    }
  }
}

function broadcast(binId, data) {
  const binClients = clients.get(binId);
  if (!binClients) return;

  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const res of binClients) {
    res.write(payload);
  }
}

module.exports = { subscribe, broadcast };
