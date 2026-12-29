FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
RUN npm ci --no-fund --no-audit
COPY backend/tsconfig.json ./backend/
COPY backend/src ./backend/src
COPY frontend ./frontend
RUN npm run build

FROM node:22-bookworm-slim AS runtime-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
RUN npm ci --omit=dev --workspace backend --include-workspace-root --no-audit --no-fund \
  && mkdir -p backend/node_modules

FROM node:22-bookworm-slim AS backend
WORKDIR /app/backend
COPY --from=runtime-deps /app/node_modules /app/node_modules
COPY --from=runtime-deps /app/backend/node_modules ./node_modules
COPY --from=runtime-deps /app/backend/package.json ./
COPY --from=build /app/backend/dist ./dist
COPY --from=build /app/backend/src/mail/mail-templates ./src/mail/mail-templates
RUN chmod 644 package.json && chmod -R a+rX ./dist ./src/mail/mail-templates \
  && mkdir -p ./files && chown node:node ./files
USER node
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node","dist/main.js"]

FROM nginx:1.28-alpine AS web
COPY --chmod=0644 deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
ENTRYPOINT ["nginx","-g","daemon off;"]
