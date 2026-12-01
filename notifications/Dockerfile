# syntax=docker/dockerfile:1
# Like the Java services, the code is built BEFORE the image (npm ci && npm run build):
# the image only installs the production dependencies and copies dist/ and the templates.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY dist ./dist
COPY templates ./templates
USER node
EXPOSE 8083
CMD ["node", "--max-old-space-size=96", "dist/main.js"]
