# Imagen portable para desplegar INPSICONNET en cualquier servicio con Docker.
# La base SQLite debe vivir en un volumen persistente (por ejemplo /data).

FROM node:24-slim

WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_FILE=/data/inpsiconnet.db

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
