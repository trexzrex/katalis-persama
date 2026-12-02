import type { NextConfig } from 'next'

const config: NextConfig = {
  async headers() {
    return [{
      source: '/akun/:path*',
      headers: [
        { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        // Preserve Origin on same-origin native POSTs; don't send referrers elsewhere.
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" },
      ],
    }]
  },
}

export default config
