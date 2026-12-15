FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --no-audit
COPY . .
RUN npx prisma generate --schema GreenShoppingCartBackend/prisma && npm run build
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["sh","-c","npx prisma migrate deploy --schema GreenShoppingCartBackend/prisma && node GreenShoppingCartBackend/seed.js && exec node GreenShoppingCartBackend/server.js"]
