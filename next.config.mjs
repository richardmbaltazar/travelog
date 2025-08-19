/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'upload.wikimedia.org', pathname: '/**' },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      { protocol: 'https', hostname: 'places.googleapis.com', pathname: '/**' },
      { protocol: 'https', hostname: 'flagcdn.com', pathname: '/**' },
    ],
    dangerouslyAllowSVG: true,
  },
  env: {
    NEXT_PUBLIC_MAPS_API_KEY: process.env.MAPS_API_KEY,
  },
};

export default nextConfig;
