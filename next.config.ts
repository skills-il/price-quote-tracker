import type { NextConfig } from 'next';

// The Skills IL App page shows the Live demo in an iframe, so the site may frame this App and
// nothing else may. Hosts are written without a scheme (valid CSP, and not outbound traffic).
// A real copy, with someone's own quotes in it, may not be framed by anyone else.
const FRAME_ANCESTORS = process.env.NEXT_PUBLIC_DEMO_MODE === '1'
  ? "frame-ancestors 'self' agentskills.co.il *.agentskills.co.il"
  : "frame-ancestors 'self'";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: FRAME_ANCESTORS },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
