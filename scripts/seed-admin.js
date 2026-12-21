import bcrypt from 'bcryptjs'
import pg from 'pg'

const { Pool } = pg

if (!process.env.DATABASE_URL || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD.')
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
})
const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12)
await pool.query(`
  INSERT INTO admin_users (email, password_hash, role, active)
  VALUES ($1, $2, 'superadmin', TRUE)
  ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, active = TRUE
`, [process.env.ADMIN_EMAIL.trim().toLowerCase(), passwordHash])
await pool.end()
console.log('Admin account created or updated.')
