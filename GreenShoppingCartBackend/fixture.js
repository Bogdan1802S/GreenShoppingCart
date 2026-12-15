import { execFileSync } from "node:child_process";
export async function fixture() {
  const url = new URL(process.env.DATABASE_URL);
  const schema = "test_" + Date.now();
  url.searchParams.set("schema", schema);
  process.env.DATABASE_URL = url.href;
  for (const args of [
    [
      "node_modules/prisma/build/index.js",
      "migrate",
      "deploy",
      "--schema",
      "GreenShoppingCartBackend/prisma",
    ],
    ["GreenShoppingCartBackend/seed.js"],
  ])
    execFileSync(process.execPath, args);
  const { app, db } = await import("./api.js");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const cleanup = async () => {
    server.close();
    await db.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    await db.$disconnect();
  };
  return { server, db, cleanup };
}
