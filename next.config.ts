import os from 'node:os'
import type { NextConfig } from 'next'

// Development assets must also load when the fixture is opened from the same LAN.
const lanOrigins = Object.values(os.networkInterfaces()).flatMap(items => items ?? [])
  .filter(item => item.family === 'IPv4' && !item.internal).map(item => item.address)

const config: NextConfig = {
  allowedDevOrigins: lanOrigins,
  async headers() {
    return ['/', '/lomba/:path*', '/kalender/:path*', '/akun/:path*', '/aspirasi/:path*'].map(source => ({
      source,
      headers: [
        { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        // Preserve Origin on same-origin native POSTs; don't send referrers elsewhere.
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" },
      ],
    }))
  },
}

export default config
