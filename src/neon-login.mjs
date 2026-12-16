import { cfg, check, HTTPError, write } from './db.mjs'

// Exchange a managed OTP on the server. The browser only receives an AI4BD cookie.
async function request(path, data) {
  const base = process.env.NEON_AUTH_BASE_URL.replace(/\/+$/, '')
  const url = new URL(base + path)
  check(url.protocol === 'https:' && !url.username && !url.password &&
    !url.search && !url.hash, 'Check the authentication configuration.', 503)
  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Origin: new URL(cfg.site).origin },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new HTTPError('Sign-in service unavailable. Try again later.', 503)
  }
  check(response.status !== 429, 'Please wait before requesting another code.', 429)
  if (path === '/sign-in/email-otp' && [400,401].includes(response.status))
    throw new HTTPError('Code incorrect or expired. Request another code.', 401)
  check(response.ok, 'Email verification service unavailable. Contact the programme team.', 503)
  return response.json().catch(() => null)
}

export async function sendNeonCode(email) {
  const result = await request('/email-otp/send-verification-otp', { email, type: 'sign-in' })
  check(result?.success === true, 'Could not confirm code delivery.', 503)
}

export async function verifyNeonCode(id, email, code) {
  check(/^\d{6}$/.test(code), 'Enter the six-digit email code.', 401)
  // Reserve a try before external I/O without holding a database transaction open.
  await write(async db => {
    const row = await db.get('otp', id)
    check(row?.provider === 'neon' && row.owner === email &&
      Date.now() < row.expires && row.tries < 5, 'Request a new code.', 401)
    await db.set('otp', id, { ...row, tries: row.tries + 1 })
  })
  const result = await request('/sign-in/email-otp', { email, otp: code })
  check(result?.user?.emailVerified === true &&
    result.user.email?.toLowerCase() === email && result.user.id,
    'The email could not be verified.', 401)
}
