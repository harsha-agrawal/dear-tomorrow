/**
 * Optional visitor counts with Cloudflare Web Analytics: no cookies, nothing stored on the device.
 * Off unless the site is built with VITE_CF_ANALYTICS_TOKEN.
 */
const TOKEN = (import.meta.env.VITE_CF_ANALYTICS_TOKEN as string | undefined)?.trim() ?? ''

export const analyticsOn = TOKEN !== ''

/** Gift links hold the letter itself, and email links hold a sign-in token. Those addresses must never be sent anywhere. */
export function isPrivateUrl(url: string): boolean {
  return /[?&#/](d|code|token|token_hash|access_token|refresh_token)=/i.test(url)
}

export function startAnalytics(): void {
  if (!analyticsOn || navigator.webdriver || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return
  // The address the page was opened with, even if the app has tidied it since.
  const opened = performance.getEntriesByType('navigation')[0]?.name ?? ''
  if ([opened, location.href, document.referrer].some(isPrivateUrl)) return
  const s = document.createElement('script')
  s.type = 'module'
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN }))
  document.head.appendChild(s)
}
