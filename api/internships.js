import { query } from './lib/db.js'
import { requireAdmin, sendJson } from './lib/auth.js'
import { isDate, isValidUrl, text } from './lib/validation.js'

function publicRow(row) {
  return {
    id: row.id,
    title: row.title,
    domain: row.domain,
    description: row.description,
    duration: row.duration,
    workMode: row.work_mode,
    stipend: row.stipend,
    openings: row.openings,
    skills: row.skills,
    eligibility: row.eligibility,
    applicationUrl: row.application_url,
    applicationOpeningDate: row.application_opening_date,
    applicationDeadline: row.application_deadline,
    status: row.status,
  }
}

function validate(body, { partial = false } = {}) {
  const fields = [
    ['title', 120, true], ['domain', 80, true], ['description', 3000, true],
    ['duration', 80, true], ['workMode', 20, true],
  ]
  const result = {}
  for (const [key, max, required] of fields) {
    if (partial && body[key] === undefined) continue
    const value = text(body[key], max, { required: !partial && required })
    if (value === null) return { error: `Invalid ${key}.` }
    if (!partial || body[key] !== undefined) result[key] = value
  }
  if (!partial || body.workMode !== undefined) {
    if (!['Remote', 'Hybrid', 'On-site'].includes(body.workMode)) return { error: 'Invalid work mode.' }
  }
  if (!partial || body.status !== undefined) {
    if (!['open', 'upcoming', 'closed'].includes(body.status)) return { error: 'Invalid status.' }
  }
  if (!partial || body.applicationUrl !== undefined) {
    if (body.applicationUrl && !isValidUrl(body.applicationUrl)) return { error: 'Application URL must use HTTP or HTTPS.' }
  }
  for (const key of ['applicationOpeningDate', 'applicationDeadline']) {
    if (body[key] != null && body[key] !== '' && !isDate(body[key])) return { error: `Invalid ${key}.` }
  }
  if (body.openings != null && (!Number.isInteger(Number(body.openings)) || Number(body.openings) < 0)) {
    return { error: 'Openings must be a non-negative integer.' }
  }
  if (body.skills != null && (!Array.isArray(body.skills) || body.skills.some((item) => typeof item !== 'string'))) {
    return { error: 'Skills must be an array of strings.' }
  }
  if (body.eligibility != null && (!Array.isArray(body.eligibility) || body.eligibility.some((item) => typeof item !== 'string'))) {
    return { error: 'Eligibility must be an array of strings.' }
  }
  return { result }
}

export default async function handler(req, res) {
  if (req.method === 'GET' && req.query.admin !== 'true') {
    try {
      const result = await query(`
        SELECT * FROM internships
        WHERE published = TRUE
          AND status <> 'closed'
          AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
        ORDER BY created_at DESC
      `)
      return sendJson(res, 200, { internships: result.rows.map(publicRow) })
    } catch (error) {
      console.error('Internship public query failed:', error)
      return sendJson(res, 503, { error: 'Internship listings are temporarily unavailable.' })
    }
  }

  const admin = await requireAdmin(req, res)
  if (!admin) return

  if (req.method === 'GET') {
    const result = await query('SELECT * FROM internships ORDER BY created_at DESC')
    return sendJson(res, 200, { internships: result.rows.map((row) => ({ ...publicRow(row), published: row.published })) })
  }

  if (req.method === 'POST') {
    const checked = validate(req.body || {})
    if (checked.error) return sendJson(res, 400, { error: checked.error })
    const v = checked.result
    const result = await query(`
      INSERT INTO internships
        (title, domain, description, duration, work_mode, stipend, openings, skills, eligibility,
         application_url, application_opening_date, application_deadline, status, published)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `, [
      v.title, v.domain, v.description, v.duration, v.workMode,
      text(req.body.stipend, 80),
      req.body.openings == null || req.body.openings === '' ? null : Number(req.body.openings),
      Array.isArray(req.body.skills) ? req.body.skills.map((item) => item.trim()).filter(Boolean) : [],
      Array.isArray(req.body.eligibility) ? req.body.eligibility.map((item) => item.trim()).filter(Boolean) : [],
      req.body.applicationUrl || null,
      req.body.applicationOpeningDate || null,
      req.body.applicationDeadline || null,
      req.body.status || 'open',
      Boolean(req.body.published),
    ])
    return sendJson(res, 201, { internship: { ...publicRow(result.rows[0]), published: result.rows[0].published } })
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    if (!req.query.id) return sendJson(res, 400, { error: 'Internship ID is required.' })
    const checked = validate(req.body || {}, { partial: req.method === 'PATCH' })
    if (checked.error) return sendJson(res, 400, { error: checked.error })
    const v = checked.result
    const result = await query(`
      UPDATE internships SET
        title = COALESCE($2, title),
        domain = COALESCE($3, domain),
        description = COALESCE($4, description),
        duration = COALESCE($5, duration),
        work_mode = COALESCE($6, work_mode),
        stipend = CASE WHEN $7::boolean THEN $8 ELSE stipend END,
        openings = CASE WHEN $9::boolean THEN $10 ELSE openings END,
        skills = COALESCE($11, skills),
        eligibility = COALESCE($12, eligibility),
        application_url = CASE WHEN $13::boolean THEN $14 ELSE application_url END,
        application_opening_date = CASE WHEN $15::boolean THEN $16 ELSE application_opening_date END,
        application_deadline = CASE WHEN $17::boolean THEN $18 ELSE application_deadline END,
        status = COALESCE($19, status),
        published = COALESCE($20, published),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `, [
      req.query.id,
      v.title ?? null, v.domain ?? null, v.description ?? null, v.duration ?? null, v.workMode ?? null,
      req.body.stipend !== undefined, req.body.stipend || null,
      req.body.openings !== undefined, req.body.openings === '' || req.body.openings == null ? null : Number(req.body.openings),
      req.body.skills !== undefined ? req.body.skills.map((item) => item.trim()).filter(Boolean) : null,
      req.body.eligibility !== undefined ? req.body.eligibility.map((item) => item.trim()).filter(Boolean) : null,
      req.body.applicationUrl !== undefined, req.body.applicationUrl || null,
      req.body.applicationOpeningDate !== undefined, req.body.applicationOpeningDate || null,
      req.body.applicationDeadline !== undefined, req.body.applicationDeadline || null,
      v.status ?? null,
      req.body.published !== undefined ? Boolean(req.body.published) : null,
    ])
    if (!result.rows[0]) return sendJson(res, 404, { error: 'Internship not found.' })
    return sendJson(res, 200, { internship: { ...publicRow(result.rows[0]), published: result.rows[0].published } })
  }

  if (req.method === 'DELETE') {
    if (!req.query.id) return sendJson(res, 400, { error: 'Internship ID is required.' })
    const result = await query('DELETE FROM internships WHERE id = $1 RETURNING id', [req.query.id])
    if (!result.rows[0]) return sendJson(res, 404, { error: 'Internship not found.' })
    return sendJson(res, 200, { success: true })
  }

  res.setHeader('Allow', 'GET, POST, PUT, PATCH, DELETE')
  return sendJson(res, 405, { error: 'Method not allowed.' })
}
