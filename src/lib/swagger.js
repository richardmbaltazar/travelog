const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Travel Optimizer API',
    version: '1.0.0',
  },
  servers: [{ url: 'http://localhost:3000' }],
  components: {
    securitySchemes: {
      // Use apiKey type so Swagger does NOT add "Bearer "
      firebaseAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'Authorization', // Header name
        description: "Paste the raw Firebase ID token (no 'Bearer ' prefix).",
      },
    },
  },
  security: [
    {
      firebaseAuth: [],
    },
  ],
  paths: {
    '/api/maps/activities/{city}': {
      get: {
        summary: 'Search activities in a city',
        parameters: [
          {
            name: 'city',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Places + optional details' },
          500: { description: 'Server error' },
        },
      },
    },
  },
};

export default swaggerSpec;
