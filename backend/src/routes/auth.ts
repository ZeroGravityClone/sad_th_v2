import { Hono } from "hono";
import { sign } from "hono/jwt";
import { Bindings, UserRecord } from "../types";
import { hashPassword, verifyPassword } from "../lib/crypto";

export const authRouter = new Hono<{ Bindings: Bindings }>();

authRouter.post("/login", async (c) => {
  let username = "";
  let password = "";

  const contentType = c.req.header("Content-Type") || "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const body = await c.req.parseBody();
    username = String(body.username || "");
    password = String(body.password || "");
  } else {
    const body = await c.req.json().catch(() => ({}));
    username = String(body.username || "");
    password = String(body.password || "");
  }

  if (!username || !password) {
    return c.json({ detail: "Usuario y contraseña requeridos." }, 400);
  }

  const user = await c.env.DB.prepare(
    "SELECT * FROM users WHERE username = ?"
  )
    .bind(username)
    .first<UserRecord>();

  if (!user) {
    return c.json({ detail: "Credenciales incorrectas." }, 400);
  }

  const isValid = await verifyPassword(password, user.hashed_password);
  if (!isValid) {
    return c.json({ detail: "Credenciales incorrectas." }, 400);
  }

  if (user.is_active === 0) {
    return c.json({ detail: "Usuario inactivo." }, 400);
  }

  const payload = {
    sub: user.username,
    id: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  };

  const token = await sign(payload, c.env.JWT_SECRET, "HS256");

  return c.json({
    access_token: token,
    token_type: "bearer",
  });
});

authRouter.post("/setup-admin", async (c) => {
  const hashedPassword = await hashPassword("4321");
  await c.env.DB.prepare(
    `INSERT OR REPLACE INTO users (id, username, hashed_password, role, permissions, is_active)
     VALUES (1, 'admin', ?, 'ADMIN', NULL, 1)`
  )
    .bind(hashedPassword)
    .run();

  return c.json({ message: "Usuario admin inicializado con clave 4321" });
});