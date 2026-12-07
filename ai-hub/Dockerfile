FROM node:22-alpine

WORKDIR /app

# Install minimal runtime dependencies so ai-hub deploys cleanly to Cloud or On-Premise
RUN npm init -y >/dev/null 2>&1 && npm pkg set type=module && npm install --omit=dev express@^5.2.1 cors@^2.8.6 zod@^4.6.7 pg@^8.13.1

COPY ai-hub/src ./src

ENV NODE_ENV=production
ENV AI_HUB_PORT=4100

EXPOSE 4100

CMD ["node", "src/server.js"]
