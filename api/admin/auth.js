import { clearSessionCookie, loginAdmin, requireAdmin, sendJson, setSessionCookie } from '../lib/auth.js'

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const action = req.query.action
    if (action === 'logout') {
      clearSessionCookie(res)
      return sendJson(res, 200, { success: true })
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!email || !password) return sendJson(res, 400, { error: 'Email and password are required.' })
    const login = await loginAdmin(email, password).catch(() => null)
    if (!login) return sendJson(res, 401, { error: 'Invalid email or password.' })
    setSessionCookie(res, login.token)
    return sendJson(res, 200, { admin: login.admin })
  }
  if (req.method === 'GET') {
    const admin = await requireAdmin(req, res)
    if (!admin) return
    return sendJson(res, 200, { admin: { id: admin.id, email: admin.email, role: admin.role } })
  }
  res.setHeader('Allow', 'GET, POST')
  return sendJson(res, 405, { error: 'Method not allowed.' })
}
