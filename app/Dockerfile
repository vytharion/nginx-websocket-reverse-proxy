FROM oven/bun:1.1

WORKDIR /app
COPY package.json server.ts ./

ENV PORT=3000
EXPOSE 3000

CMD ["bun", "run", "server.ts"]
