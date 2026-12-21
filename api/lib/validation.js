export const REFERENCE_PATTERN = /^S2C\/[A-Z0-9][A-Z0-9_-]{1,29}\/20\d{2}\/\d{3,12}$/

export function text(value, max, { required = false } = {}) {
  if (typeof value !== 'string') return required ? null : ''
  const trimmed = value.trim()
  if (required && !trimmed) return null
  return trimmed.length <= max ? trimmed : null
}

export function isValidUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
  } catch {
    return false
  }
}

export function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}
