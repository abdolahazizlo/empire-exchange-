FROM node:20-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --chown=node:node . .
RUN mkdir -p /app/data && chown -R node:node /app

ENV HOST=0.0.0.0
ENV PORT=3000
ENV DATABASE_PATH=/app/data/az-exchange.sqlite

USER node
EXPOSE 3000
CMD ["npm", "start"]
