import express from 'express';
import sgMail from '@sendgrid/mail';
import path from 'path';
import { fileURLToPath } from 'url';
import { bearerToken, tokenMatches } from './board/auth.js';
import { boardPayload } from './board/payload.js';
import {
  authenticationOptions,
  authenticationVerify,
  passkeyRegistered,
  registrationOptions,
  registrationVerify,
} from './board/passkey.js';
import { issueSession, readCookie, sessionValid } from './board/session.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;
app.set('trust proxy', 1);

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const unlockHits = new Map();

function boardAuthorized(req) {
  if (sessionValid(readCookie(req))) return true;
  return tokenMatches(process.env.BOARD_ACCESS_TOKEN, bearerToken(req.get('authorization')));
}

function clientAddress(req) {
  return req.ip || 'unknown';
}

function allowUnlock(ip) {
  const now = Date.now();
  const recent = (unlockHits.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 8) {
    unlockHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  unlockHits.set(ip, recent);
  return true;
}

function guard(handler) {
  return (req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.status(400).json({ error: 'Request failed' });
    });
  };
}

// Middleware
app.use(express.json({ limit: '20kb' }));

async function sendBoard(req, res) {
  if (!boardAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized', passkey: passkeyRegistered(req) });
  }

  const payload = await boardPayload();
  res.set('Cache-Control', 'no-store');
  res.json({ ...payload, passkey: passkeyRegistered(req) });
}

app.get('/api/board', guard(sendBoard));
app.get('/api/build-agents', guard(sendBoard));

app.post('/api/build-agents/unlock', guard(async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!tokenMatches(process.env.BOARD_ACCESS_TOKEN, password)) {
    if (!allowUnlock(clientAddress(req))) return res.status(429).json({ error: 'Too many attempts' });
    return res.status(401).json({ error: 'Unauthorized', passkey: passkeyRegistered(req) });
  }

  issueSession(req, res);
  const payload = await boardPayload();
  res.json({ ...payload, passkey: passkeyRegistered(req) });
}));

app.post('/api/build-agents/passkey/register/options', guard(async (req, res) => {
  if (!boardAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });
  res.json(await registrationOptions(req, res));
}));

app.post('/api/build-agents/passkey/register/verify', guard(async (req, res) => {
  if (!boardAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });
  const ok = await registrationVerify(req, res, req.body);
  if (!ok) return res.status(400).json({ error: 'Face ID was not saved' });
  res.json({ passkey: true });
}));

app.post('/api/build-agents/passkey/login/options', guard(async (req, res) => {
  const options = await authenticationOptions(req, res);
  if (!options) return res.status(404).json({ error: 'Face ID is not set up on this site yet' });
  res.json(options);
}));

app.post('/api/build-agents/passkey/login/verify', guard(async (req, res) => {
  const ok = await authenticationVerify(req, res, req.body);
  if (!ok) return res.status(401).json({ error: 'Face ID did not open the board' });
  issueSession(req, res);
  const payload = await boardPayload();
  res.json({ ...payload, passkey: true });
}));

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

