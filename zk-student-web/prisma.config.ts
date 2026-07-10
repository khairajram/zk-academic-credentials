process.env.DATABASE_URL = "postgresql://neondb_owner:npg_9oFyiwbTu1fN@ep-small-mode-a4dbuv7d-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";


import { defineConfig, env } from "prisma/config";



export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
