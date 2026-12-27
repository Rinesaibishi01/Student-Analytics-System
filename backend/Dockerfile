FROM node:22-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
# Procesi nuk ekzekutohet si root
USER node
EXPOSE 5000
CMD ["node", "server.js"]
