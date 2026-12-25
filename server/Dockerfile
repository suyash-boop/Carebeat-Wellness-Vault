# CareBeat API
FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production

# Dependencies first so code changes reuse this layer. Dev dependencies stay:
# the Prisma CLI applies migrations when the container starts.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --include=dev --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
