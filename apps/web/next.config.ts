import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@tanah-batak/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 80],
  },
};

export default nextConfig;
