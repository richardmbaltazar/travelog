# BUILD PIPELINE
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production=false --prefer-offline --no-cache

COPY . .
RUN yarn build

# PRODUCTION
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production --prefer-offline --no-cache \
    && yarn cache clean

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./next.config.mjs

RUN rm -rf /usr/share/doc /usr/share/man /usr/share/info /var/cache/apk/*

EXPOSE 3000

CMD ["yarn", "start"]