# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM nginx:1.28-alpine
COPY docker/nginx/web.conf /etc/nginx/conf.d/default.conf
COPY docker/nginx/proxy.conf /etc/nginx/mossline-proxy.conf
COPY --from=build /app/frontend/dist/ /usr/share/nginx/html/
EXPOSE 80
