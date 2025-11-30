FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev=false

COPY . .

RUN chmod +x run_tests.sh

ENV NODE_ENV=production

ENTRYPOINT ["./run_tests.sh"]
