FROM node:20-alpine

# ffmpeg bat buoc de NMS transcode RTMP -> HLS
RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY package*.json ./
RUN npm install --production --legacy-peer-deps

COPY src/ ./src/

# Tao thu muc media va uploads
RUN mkdir -p /app/media/live \
    /app/src/uploads/avatars \
    /app/src/uploads/banners \
    /app/src/uploads/posts \
    /app/src/uploads/thumbnails

EXPOSE 4000 1940 8080

CMD ["node", "src/server.js"]
