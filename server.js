const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'bear_token';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

if (!process.env.JWT_SECRET) {
  console.warn('[warn] JWT_SECRET set nahi hai - random secret use ho raha hai (restart pe sab log logout ho jayenge).');
}

app.set('trust proxy', 1); // Render proxy ke peeche chalta hai
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// ---------- tiny JSON "database" ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');

const readUsers = () => {
  try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch { return []; }
};
const writeUsers = (users) => {
  const tmp = USERS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(users, null, 2));
  fs.renameSync(tmp, USERS_FILE);
};

// ---------- helpers ----------
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt });

const hits = new Map(); // simple in-memory rate limit
function rateLimit(max, windowMs) {
  return (req, res, next) => {
    const key = req.ip + ':' + req.path;
    const now = Date.now();
    const rec = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (rec.length >= max) {
      return res.status(429).json({ error: 'Bahut zyada attempts. Thodi der baad try karo.' });
    }
    rec.push(now);
    hits.set(key, rec);
    next();
  };
}
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

function setSession(res, user, remember) {
  const maxAge = remember ? 30 * 24 * 3600 * 1000 : 24 * 3600 * 1000;
  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: Math.floor(maxAge / 1000) });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: remember ? maxAge : undefined, // session cookie agar remember off ho
  });
}

function getUser(req) {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return null;
  try {
    const { sub } = jwt.verify(token, JWT_SECRET);
    return readUsers().find((u) => u.id === sub) || null;
  } catch { return null; }
}

// ---------- API ----------
app.post('/api/register', rateLimit(10, 15 * 60 * 1000), async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2 || name.length > 40) return res.status(400).json({ error: 'Naam 2 se 40 characters ka hona chahiye.' });
  if (!emailRe.test(email)) return res.status(400).json({ error: 'Valid email daalo.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password kam se kam 8 characters ka hona chahiye.' });

  const users = readUsers();
  if (users.some((u) => u.email === email)) return res.status(409).json({ error: 'Is email se account pehle se hai.' });

  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeUsers(users);
  setSession(res, user, true);
  res.status(201).json({ user: publicUser(user) });
});

app.post('/api/login', rateLimit(10, 15 * 60 * 1000), async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const remember = !!req.body.remember;

  const user = readUsers().find((u) => u.email === email);
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Email ya password galat hai.' });

  setSession(res, user, remember);
  res.json({ user: publicUser(user) });
});

app.post('/api/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Login nahi hai.' });
  res.json({ user: publicUser(user) });
});

app.get('/healthz', (req, res) => res.send('ok'));

// ---------- pages ----------
app.get('/dashboard', (req, res) => {
  if (!getUser(req)) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.use(express.static(path.join(__dirname, 'public'), { maxAge: IS_PROD ? '1d' : 0, index: 'index.html' }));

app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`Server chal raha hai: http://localhost:${PORT}`));
