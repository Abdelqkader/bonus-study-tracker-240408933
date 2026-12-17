# syntax=docker/dockerfile:1

# ---- Stage 1: install production dependencies only ----
FROM node:24-alpine AS deps
WORKDIR /app
# Copy only the manifests first so this layer is cached until dependencies change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- Stage 2: small runtime image ----
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .
# Run as the unprivileged "node" user that ships with the official image.
USER node
EXPOSE 3000
# No .env inside the image: Compose supplies the variables.
CMD ["node", "server.js"]
