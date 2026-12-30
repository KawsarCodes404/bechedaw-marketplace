import type { NextConfig } from 'next';
const config: NextConfig = {
  devIndicators: false,
  turbopack: { root: process.cwd() },
  async rewrites() {
    const api = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');
    return [{ source: '/api/:path*', destination: api + '/api/:path*' }];
  },
};
export default config;
