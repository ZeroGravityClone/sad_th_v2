import { Hono } from "hono";
import { verify } from "hono/jwt";
import { Bindings, Variables, JWTPayload } from "../types";
import { getB2Client } from "../lib/b2";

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

  const format = c.req.query("format") === "json" ? "json" : "sql";

  const schemaObjects = await c.env.DB.prepare(
    "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name"
  ).all<{ type: string; name: string; sql: string }>();

  const objects = schemaObjects.results.filter(
    (object) => !object.name.startsWith("sqlite_") && !object.name.startsWith("_cf_")
  );

  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `respaldo_sad_th_${stamp}.${format}`;

  if (format === "json") {
    const schema: string[] = [];
    const tables: Record<string, Record<string, unknown>[]> = {};

    for (const object of objects) {
      schema.push(`${object.sql.replace(/^CREATE (TABLE|INDEX) /i, "CREATE $1 IF NOT EXISTS ")};`);
      if (object.type !== "table") continue;
      const rows = await c.env.DB.prepare(`SELECT * FROM "${object.name}"`).all<Record<string, unknown>>();
      tables[object.name] = rows.results;
    }

    const payload = {
      system: "SAD-TH v2",
      format: "json",
      generated_at: new Date().toISOString(),
      schema,
      tables,
    };

    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  }

  const statements: string[] = ["PRAGMA foreign_keys=OFF;", "BEGIN TRANSACTION;"];
  const inserts: string[] = [];

  for (const object of objects) {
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

  return new Response(statements.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "application/sql; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
});

backupRouter.get("/health", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  let d1 = "error";
  try {
    const probe = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    d1 = probe ? "ok" : "error";
  } catch {
    d1 = "error";
  }

  let b2 = "error";
  try {
    let doc: { b2_key: string } | null = null;
    try {
      doc = await c.env.DB.prepare("SELECT b2_key FROM worker_documents ORDER BY id LIMIT 1").first<{ b2_key: string }>();
    } catch {
      doc = null;
    }
    const client = getB2Client(c.env.B2_APPLICATION_KEY_ID, c.env.B2_APPLICATION_KEY);
    const target = doc
      ? `https://${c.env.B2_ENDPOINT}/${c.env.B2_BUCKET_NAME}/${doc.b2_key}`
      : `https://${c.env.B2_ENDPOINT}/${c.env.B2_BUCKET_NAME}?max-keys=1`;
    const res = await client.fetch(target, { method: "GET", signal: AbortSignal.timeout(8000) });
    b2 = res.ok ? "ok" : "error";
    if (res.body) {
      try {
        await res.body.cancel();
      } catch {
        b2 = "error";
      }
    }
  } catch {
    b2 = "error";
  }

  return c.json({ d1, b2, generated_at: new Date().toISOString() });
});
