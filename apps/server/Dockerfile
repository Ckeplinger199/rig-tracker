FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY tsconfig.base.json ./
COPY apps ./apps
COPY db ./db

RUN npm install
RUN npm run build -w apps/server

CMD ["npm", "run", "start:api", "-w", "apps/server"]

