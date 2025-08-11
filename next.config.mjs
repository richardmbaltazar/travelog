/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['upload.wikimedia.org', 'lh3.googleusercontent.com'],
    dangerouslyAllowSVG: true,
  },
};

export default nextConfig;
