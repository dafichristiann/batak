import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@tanah-batak/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
