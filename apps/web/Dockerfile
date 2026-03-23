FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY tsconfig.base.json ./
COPY apps ./apps

RUN npm install
RUN npm run build -w apps/web

CMD ["npm", "run", "preview", "-w", "apps/web"]

