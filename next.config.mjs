/** @type {import('next').NextConfig} */
const nextConfig = {
  // productionBrowserSourceMaps: true, // for client
  // webpack(config, { isServer }) {
  //   if (isServer) {
  //     config.devtool = 'source-map'; // enable server source maps
  //   }
  //   return config;
  // },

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
};

export default nextConfig;
