const PHONE = /^\+?[0-9][0-9 -]{5,19}$/

export function isPhone(value: unknown): value is string {
  if (typeof value !== 'string' || value !== value.trim() || !PHONE.test(value)) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15
}
