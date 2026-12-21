import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { query } from './db.js'

const COOKIE_NAME = 's2c_admin_session'
const SESSION_MAX_AGE = 8 * 60 * 60

function secretKey() {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters.')
  }
  return new TextEncoder().encode(secret)
}

export function sendJson(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  return res.status(status).json(body)
}

export function parseCookies(req) {
  const header = req.headers.cookie || ''
  return Object.fromEntries(header.split(';').map((part) => {
    const [name, ...value] = part.trim().split('=')
    return [decodeURIComponent(name), decodeURIComponent(value.join('='))]
  }).filter(([name]) => name))
}

export async function authenticateAdmin(req) {
  try {
    const token = parseCookies(req)[COOKIE_NAME]
    if (!token) return null
    const { payload } = await jwtVerify(token, secretKey())
    if (!payload.sub) return null
    const result = await query(
      'SELECT id, email, role, active FROM admin_users WHERE id = $1',
      [payload.sub],
    )
    const admin = result.rows[0]
    if (!admin || !admin.active) return null
    return admin
  } catch {
    return null
  }
}

export async function requireAdmin(req, res) {
  const admin = await authenticateAdmin(req)
  if (!admin) {
    sendJson(res, 401, { error: 'Admin authentication required.' })
    return null
  }
  return admin
}

export async function loginAdmin(email, password) {
  const result = await query(
    'SELECT id, email, password_hash, role, active FROM admin_users WHERE lower(email) = lower($1)',
    [email],
  )
  const admin = result.rows[0]
  if (!admin || !admin.active || !await bcrypt.compare(password, admin.password_hash)) {
    return null
  }
  const token = await new SignJWT({ role: admin.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(admin.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey())
  return { token, admin: { id: admin.id, email: admin.email, role: admin.role } }
}

export function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}${secure}`)
}

export function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`)
}
