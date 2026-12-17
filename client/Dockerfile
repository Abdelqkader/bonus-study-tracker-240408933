# syntax=docker/dockerfile:1

# ---- Stage 1: build the React app with Node ----
FROM node:24-alpine AS build
WORKDIR /app
# Manifests first: "npm ci" is cached until the dependencies change.
COPY package.json package-lock.json ./
RUN npm ci
# Then the source code (changes often).
COPY . .
RUN npm run build

# ---- Stage 2: serve the static files with nginx (no Node, no source code) ----
# The unprivileged image runs nginx as a non-root user and listens on 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
