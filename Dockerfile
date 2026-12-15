# Build the TypeScript and widget on the development machine with npm run build.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit && npm cache clean --force
COPY dist/index.js ./dist/
COPY dist/db/client.js ./dist/db/
COPY dist/db/schema ./dist/db/schema
COPY dist/domain ./dist/domain
COPY dist/mcp ./dist/mcp
COPY dist/search ./dist/search
COPY dist/providers/street-view.js ./dist/providers/
COPY dist/widget ./dist/widget
ENV NODE_ENV=production
USER node
CMD ["node", "dist/index.js"]
