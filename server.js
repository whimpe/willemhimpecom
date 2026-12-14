import express from 'express';
import sgMail from '@sendgrid/mail';
import path from 'path';
import { fileURLToPath } from 'url';
import { bearerToken, tokenMatches } from './board/auth.js';
import { boardPayload } from './board/payload.js';
import { recordVisit } from './board/visits.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const visitHits = new Map();

function boardAuthorized(req) {
  return tokenMatches(process.env.BOARD_ACCESS_TOKEN, bearerToken(req.get('authorization')));
}

function allowVisit(ip) {
  const now = Date.now();
  const recent = (visitHits.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 20) {
    visitHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  visitHits.set(ip, recent);
  if (visitHits.size > 2000) {
    for (const [key, times] of visitHits) {
      if (times.every((time) => now - time >= 60_000)) visitHits.delete(key);
    }
  }
  return true;
}

// Middleware
app.use(express.json({ limit: '20kb' }));

app.get('/api/board', async (req, res) => {
  if (!boardAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const payload = await boardPayload();
    res.set('Cache-Control', 'no-store');
    res.json(payload);
  } catch (error) {
    console.error('Board error:', error);
    res.status(500).json({ error: 'Failed to load the board' });
  }
});

app.post('/api/visit', (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!allowVisit(ip)) return res.status(429).end();

  const referrer = typeof req.body?.referrer === 'string' ? req.body.referrer : '';
  const page = typeof req.body?.page === 'string' ? req.body.page : '/';
  recordVisit({ referrer, page });
  res.status(204).end();
});

// Serve static files from the dist folder
app.use(express.static(path.join(__dirname, 'dist')));

// API endpoint for sending emails
app.post('/api/send-email', async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const msg = {
    to: 'willem@relivo.io',
    from: 'noreply@relivo.io', // Must be a verified sender in SendGrid
    replyTo: email,
    subject: `[${subject}] from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <hr />
      <p><strong>Message:</strong></p>
      <p>${message.replace(/\n/g, '<br>')}</p>
    `,
  };

  try {
    await sgMail.send(msg);
    res.json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    console.error('SendGrid error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// API endpoint for fetching podcast RSS feed
app.get('/api/podcast-feed', async (req, res) => {
  try {
    const response = await fetch('https://anchor.fm/s/d4838a40/podcast/rss');

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch podcast feed' });
    }

    const text = await response.text();
    res.set('Content-Type', 'application/xml');
    res.set('Cache-Control', 'no-store');
    res.send(text);
  } catch (error) {
    console.error('Failed to fetch RSS feed:', error);
    res.status(500).json({ error: 'Failed to fetch podcast feed' });
  }
});

// SPA fallback - serve index.html for all other routes (with no-cache headers)
app.get('*', (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Serving static files from: ${path.join(__dirname, 'dist')}`);
  // Log dist contents on startup for debugging
  import('fs').then(fs => {
    try {
      const files = fs.readdirSync(path.join(__dirname, 'dist'));
      console.log('Dist folder contents:', files);
    } catch (e) {
      console.error('Could not read dist folder:', e.message);
    }
  });
});

