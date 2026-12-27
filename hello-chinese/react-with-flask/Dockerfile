FROM node:24

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_SITE_URL
ARG RENDER_EXTERNAL_URL

RUN npm run build

RUN npm install -g serve@14.2.8

EXPOSE 3000

CMD ["sh", "-c", "serve dist -l ${PORT:-3000}"]
