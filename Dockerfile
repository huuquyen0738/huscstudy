# syntax=docker/dockerfile:1

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HUSC_DATA_DIR=/app/data \
    PORT=3000

# Cài phụ thuộc trước để tận dụng cache layer
COPY package.json package-lock.json ./
RUN npm ci

# Sao chép mã nguồn và build
COPY . .
RUN npm run build

# Thư mục dữ liệu ghi được (DB JSON, tệp tải lên, cache TTS) — nên gắn volume/disk tại đây
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node

VOLUME ["/app/data"]
EXPOSE 3000

CMD ["sh", "-c", "npm run start -- -H 0.0.0.0 -p ${PORT:-3000}"]
