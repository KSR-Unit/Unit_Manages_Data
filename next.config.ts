import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "frame-ancestors 'self' https://script.google.com https://*.googleusercontent.com https://*.google.com;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
