FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs google-apps-script.gs ./
COPY public ./public
RUN mkdir -p data uploads
EXPOSE 3456
CMD ["node", "server.mjs"]
