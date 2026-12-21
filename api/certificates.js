import { query } from './lib/db.js'
import { requireAdmin, sendJson } from './lib/auth.js'
import { REFERENCE_PATTERN, isDate, text } from './lib/validation.js'

const verificationAttempts = new Map()

function publicCertificate(row) {
  return {
    recipientName: row.recipient_name,
    programName: row.program_name,
    issueDate: row.issue_date,
    status: row.status,
  }
}

function isRateLimited(req) {
  const forwarded = req.headers['x-forwarded-for']
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : 'unknown'
  const now = Date.now()
  const recent = (verificationAttempts.get(ip) || []).filter((time) => now - time < 60_000)
  if (recent.length >= 20) return true
  recent.push(now)
  verificationAttempts.set(ip, recent)
  return false
}

export default async function handler(req, res) {
  if (req.method === 'POST' && req.query.admin !== 'true') {
    if (isRateLimited(req)) return sendJson(res, 429, { error: 'Too many verification attempts. Please try again later.' })
    const reference = typeof req.body?.referenceNumber === 'string'
      ? req.body.referenceNumber.trim().toUpperCase()
      : ''
    if (!REFERENCE_PATTERN.test(reference)) {
      return sendJson(res, 400, { outcome: 'invalid_format', error: 'Invalid reference number format.' })
    }
    try {
      const result = await query(
        'SELECT recipient_name, program_name, issue_date, status FROM certificates WHERE reference_number = $1',
        [reference],
      )
      if (!result.rows[0]) return sendJson(res, 404, { outcome: 'not_found', error: 'Certificate not found.' })
      if (result.rows[0].status === 'revoked') {
        return sendJson(res, 200, { outcome: 'revoked', error: 'This certificate has been revoked.' })
      }
      return sendJson(res, 200, { outcome: 'valid', certificate: publicCertificate(result.rows[0]) })
    } catch (error) {
      console.error('Certificate verification failed:', error)
      return sendJson(res, 503, { outcome: 'server_error', error: 'Certificate verification is temporarily unavailable.' })
    }
  }

  const admin = await requireAdmin(req, res)
  if (!admin) return

  if (req.method === 'GET') {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toUpperCase() : ''
    const result = search
      ? await query('SELECT * FROM certificates WHERE reference_number LIKE $1 ORDER BY created_at DESC', [`%${search}%`])
      : await query('SELECT * FROM certificates ORDER BY created_at DESC')
    return sendJson(res, 200, { certificates: result.rows.map((row) => ({
      id: row.id,
      referenceNumber: row.reference_number,
      recipientName: row.recipient_name,
      programName: row.program_name,
      issueDate: row.issue_date,
      status: row.status,
    })) })
  }

  if (req.method === 'POST') {
    const referenceNumber = typeof req.body?.referenceNumber === 'string'
      ? req.body.referenceNumber.trim().toUpperCase()
      : ''
    const recipientName = text(req.body?.recipientName, 120, { required: true })
    const programName = text(req.body?.programName, 160, { required: true })
    const issueDate = req.body?.issueDate
    const status = req.body?.status || 'valid'
    if (!REFERENCE_PATTERN.test(referenceNumber)) return sendJson(res, 400, { error: 'Invalid or missing reference number format.' })
    if (!recipientName || !programName || !isDate(issueDate)) return sendJson(res, 400, { error: 'Recipient name, program name, and valid issue date are required.' })
    if (!['valid', 'revoked'].includes(status)) return sendJson(res, 400, { error: 'Invalid certificate status.' })
    try {
      const result = await query(`
        INSERT INTO certificates (reference_number, recipient_name, program_name, issue_date, status)
        VALUES ($1,$2,$3,$4,$5) RETURNING *
      `, [referenceNumber, recipientName, programName, issueDate, status])
      return sendJson(res, 201, { certificate: {
        id: result.rows[0].id,
        referenceNumber: result.rows[0].reference_number,
        recipientName: result.rows[0].recipient_name,
        programName: result.rows[0].program_name,
        issueDate: result.rows[0].issue_date,
        status: result.rows[0].status,
      } })
    } catch (error) {
      if (error?.code === '23505') return sendJson(res, 409, { error: 'Reference number already exists.' })
      console.error('Certificate creation failed:', error)
      return sendJson(res, 503, { error: 'Unable to save the certificate.' })
    }
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    if (!req.query.id) return sendJson(res, 400, { error: 'Certificate ID is required.' })
    const recipientName = req.body?.recipientName !== undefined ? text(req.body.recipientName, 120, { required: true }) : undefined
    const programName = req.body?.programName !== undefined ? text(req.body.programName, 160, { required: true }) : undefined
    if (recipientName === null || programName === null) return sendJson(res, 400, { error: 'Invalid certificate details.' })
    if (req.body?.issueDate !== undefined && !isDate(req.body.issueDate)) return sendJson(res, 400, { error: 'Invalid issue date.' })
    if (req.body?.status !== undefined && !['valid', 'revoked'].includes(req.body.status)) return sendJson(res, 400, { error: 'Invalid certificate status.' })
    if (req.body?.referenceNumber !== undefined) {
      const referenceNumber = req.body.referenceNumber.trim().toUpperCase()
      if (!REFERENCE_PATTERN.test(referenceNumber)) return sendJson(res, 400, { error: 'Invalid reference number format.' })
      req.body.referenceNumber = referenceNumber
    }
    try {
      const result = await query(`
        UPDATE certificates SET
          reference_number = COALESCE($2, reference_number),
          recipient_name = COALESCE($3, recipient_name),
          program_name = COALESCE($4, program_name),
          issue_date = COALESCE($5, issue_date),
          status = COALESCE($6, status),
          updated_at = NOW()
        WHERE id = $1 RETURNING *
      `, [
        req.query.id,
        req.body.referenceNumber ?? null,
        recipientName ?? null,
        programName ?? null,
        req.body.issueDate ?? null,
        req.body.status ?? null,
      ])
      if (!result.rows[0]) return sendJson(res, 404, { error: 'Certificate not found.' })
      return sendJson(res, 200, { certificate: {
        id: result.rows[0].id,
        referenceNumber: result.rows[0].reference_number,
        recipientName: result.rows[0].recipient_name,
        programName: result.rows[0].program_name,
        issueDate: result.rows[0].issue_date,
        status: result.rows[0].status,
      } })
    } catch (error) {
      if (error?.code === '23505') return sendJson(res, 409, { error: 'Reference number already exists.' })
      console.error('Certificate update failed:', error)
      return sendJson(res, 503, { error: 'Unable to update the certificate.' })
    }
  }

  res.setHeader('Allow', 'GET, POST, PUT, PATCH')
  return sendJson(res, 405, { error: 'Method not allowed.' })
}
