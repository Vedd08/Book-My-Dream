import { Request, Response, NextFunction } from 'express'
import { createHash, createHmac, timingSafeEqual } from 'crypto'
import LoginAttempt from '../models/LoginAttempt'

const SESSION_MS = 12 * 60 * 60 * 1000
const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 8

// There are deliberately no default credentials: without both variables, login is off.
function credentials() {
  const username = process.env.ADMIN_USERNAME
  const password = process.env.ADMIN_PASSWORD
  return username && password ? { username, password } : null
}

function safeEqual(a: string, b: string) {
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(a), digest(b))
}

// The key comes from the credentials, so changing the password ends every session.
function sign(payload: string, c: { username: string; password: string }) {
  return createHmac('sha256', `bmdt-session:${c.username}:${c.password}`).update(payload).digest('base64url')
}

/** POST /api/auth/login — returns a signed token that expires */
export async function loginHandler(req: Request, res: Response) {
  const c = credentials()
  if (!c) return res.status(503).json({ error: 'Admin login is not configured' })

  const { username, password } = req.body ?? {}
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username and password are required' })
  }

  try {
    const now = Date.now()
    // Render sits behind Cloudflare, which sets the visitor's real address itself.
    // Counted per address and time window, before the password is checked.
    const visitor = (process.env.RENDER && req.get('cf-connecting-ip')) || req.ip
    const key = `${visitor}:${Math.floor(now / WINDOW_MS)}`
    const attempt = await LoginAttempt.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now + WINDOW_MS) } },
      { upsert: true, returnDocument: 'after' }
    )
    if ((attempt?.count ?? 0) > MAX_ATTEMPTS) {
      return res.status(429).json({ error: 'Too many attempts. Please try again in 15 minutes.' })
    }

    const userOk = safeEqual(username, c.username)
    const passOk = safeEqual(password, c.password)
    if (!userOk || !passOk) return res.status(401).json({ error: 'Invalid credentials' })

    await LoginAttempt.deleteOne({ _id: key })
    const payload = String(now + SESSION_MS)
    res.json({ token: `${payload}.${sign(payload, c)}`, username })
  } catch (err) {
    console.error('[login] failed:', err)
    res.status(500).json({ error: 'Login failed' })
  }
}

/** Middleware — verifies Bearer token on protected admin routes */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const c = credentials()
  const auth = req.headers.authorization ?? ''
  const [payload, signature] = (auth.startsWith('Bearer ') ? auth.slice(7) : '').split('.')
  if (!c || !payload || !signature || !safeEqual(signature, sign(payload, c)) || !(Number(payload) > Date.now())) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
}
