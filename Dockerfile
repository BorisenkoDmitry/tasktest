FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci --no-fund --no-audit
COPY . .
