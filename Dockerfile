# One container: builds the web app and runs the SAP middleware that also serves it.
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app/middleware
COPY middleware/package.json ./
RUN npm install --omit=dev
COPY middleware/ ./
COPY --from=build /app/dist /app/dist
ENV STATIC_DIR=../dist PORT=3009 HOST=0.0.0.0
EXPOSE 3009
CMD ["node", "server.js"]
