# hookbin

Receive & inspect webhooks in real-time. A self-hosted alternative to webhook.site.

**Live:** [hookbin-production.up.railway.app](https://hookbin-production.up.railway.app)

Built by **Sayed Abdul Karim**

## Features

- Create unique webhook URLs instantly
- Capture all HTTP methods (GET, POST, PUT, DELETE, PATCH, etc.)
- Inspect headers, body, query params, and metadata
- Real-time updates via Server-Sent Events (no page refresh needed)
- Auto-cleanup: bins expire after 24 hours
- Rate limiting and security headers built-in

## Tech Stack

- **Backend:** Express.js (Node.js)
- **Database:** SQLite (better-sqlite3)
- **Real-time:** Server-Sent Events (SSE)
- **Frontend:** Vanilla HTML/CSS/JS
- **Deploy:** Railway

## Quick Start

```bash
# Install dependencies
npm install

# Start server
npm start

# Dev mode (auto-reload)
npm run dev
```

Open `http://localhost:3000` in your browser.

## Usage

1. Click **"Create New Bin"** to get a unique webhook URL
2. Point your service (Stripe, GitHub, Razorpay, etc.) to that URL
3. Watch requests appear in real-time on the dashboard

### Test with curl

```bash
curl -X POST http://localhost:3000/w/{your-bin-id} \
  -H "Content-Type: application/json" \
  -d '{"event":"test","data":"hello"}'
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Server host |
| `DB_PATH` | `./data/hookbin.db` | SQLite database path |

## License

MIT
