/** @type {import('next').NextConfig} */

// The browser only ever talks to this Next.js app. Requests to /api/* are proxied
// to the Express backend, which keeps the auth cookie first-party (same origin),
// avoids CORS entirely and lets the backend URL stay private.
//
// NOTE: rewrites are resolved at build time, so BACKEND_URL must be set when you
// run `next build` (not just `next start`).
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

module.exports = nextConfig;
