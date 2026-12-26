FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y \
  chromium \
  fonts-noto-core \
  ca-certificates \
  --no-install-recommends && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV NO_OPEN=1

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev

COPY client/package*.json ./client/
RUN npm --prefix client install
COPY client ./client
RUN npm --prefix client run build

COPY server ./server
COPY Data ./Data

EXPOSE 3000
CMD ["node", "server/index.js"]
