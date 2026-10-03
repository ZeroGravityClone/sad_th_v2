import { Hono } from "hono";
import { verify } from "hono/jwt";
import { Bindings, Variables, JWTPayload } from "../types";

export const backupRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

backupRouter.use("*", async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ detail: "No autorizado." }, 401);
  }
  const token = authHeader.substring(7);
  try {
    const payload = (await verify(token, c.env.JWT_SECRET, "HS256")) as unknown as JWTPayload;
    c.set("jwtPayload", payload);
    await next();
  } catch {
    return c.json({ detail: "Token inválido o expirado." }, 401);
  }
});

const sqlLiteral = (value: unknown): string => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (value instanceof Uint8Array) {
    return `x'${Array.from(value).map((byte) => byte.toString(16).padStart(2, "0")).join("")}'`;
  }
  return `'${String(value).replace(/'/g, "''")}'`;
};

backupRouter.get("/backup", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const schemaObjects = await c.env.DB.prepare(
    "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name"
  ).all<{ type: string; name: string; sql: string }>();

  const statements: string[] = ["PRAGMA foreign_keys=OFF;", "BEGIN TRANSACTION;"];
  const inserts: string[] = [];

  for (const object of schemaObjects.results) {
    if (object.name.startsWith("sqlite_") || object.name.startsWith("_cf_")) continue;

    statements.push(`${object.sql.replace(/^CREATE (TABLE|INDEX) /i, "CREATE $1 IF NOT EXISTS ")};`);
    if (object.type !== "table") continue;

    const rows = await c.env.DB.prepare(`SELECT * FROM "${object.name}"`).all<Record<string, unknown>>();
    if (rows.results.length === 0) continue;

    const columns = Object.keys(rows.results[0]);
    const columnList = columns.map((column) => `"${column}"`).join(", ");

    for (const row of rows.results) {
      const values = columns.map((column) => sqlLiteral(row[column])).join(", ");
      inserts.push(`INSERT OR REPLACE INTO "${object.name}" (${columnList}) VALUES (${values});`);
      if (inserts.length >= 20) {
        statements.push(...inserts);
        inserts.length = 0;
      }
    }
  }

  if (inserts.length > 0) statements.push(...inserts);
  statements.push("COMMIT;");

  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(statements.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "application/sql; charset=utf-8",
      "Content-Disposition": `attachment; filename="respaldo_sad_th_${stamp}.sql"`,
    },
  });
});
