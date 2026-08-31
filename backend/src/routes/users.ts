import { Hono, Context } from "hono";
import { verify } from "hono/jwt";
import { Bindings, Variables, UserRecord, JWTPayload } from "../types";
import { hashPassword } from "../lib/crypto";

type AppContext = Context<{ Bindings: Bindings; Variables: Variables }>;

export const usersRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

usersRouter.use(async (c, next) => {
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

usersRouter.get("/me", async (c) => {
  const payload = c.get("jwtPayload");
  const user = (await c.env.DB.prepare(
    "SELECT id, username, role, permissions, is_active, created_at FROM users WHERE id = ?"
  )
    .bind(payload.id)
    .first()) as unknown as UserRecord | null;

  if (!user) {
    return c.json({ detail: "Usuario no encontrado." }, 404);
  }

  return c.json({
    ...user,
    permissions: user.permissions ? JSON.parse(user.permissions) : null,
  });
});

const getAllUsersHandler = async (c: AppContext) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const { results } = await c.env.DB.prepare(
    "SELECT id, username, role, permissions, is_active, created_at FROM users ORDER BY id DESC"
  ).all();

  const formatted = (results as unknown as UserRecord[]).map((u) => ({
    ...u,
    permissions: u.permissions ? JSON.parse(u.permissions) : null,
  }));

  return c.json(formatted);
};

usersRouter.get("/", getAllUsersHandler);
usersRouter.get("", getAllUsersHandler);

const createUserHandler = async (c: AppContext) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const body = await c.req.json();
  const { username, password, role = "GUEST", permissions = null } = body;

  if (!username || !password) {
    return c.json({ detail: "Nombre de usuario y contraseña requeridos." }, 400);
  }

  if (String(password).length < 4) {
    return c.json({ detail: "La contraseña debe tener al menos 4 caracteres." }, 400);
  }

  const existing = await c.env.DB.prepare(
    "SELECT id FROM users WHERE username = ?"
  )
    .bind(username)
    .first();

  if (existing) {
    return c.json({ detail: "El nombre de usuario ya está en uso." }, 400);
  }

  const hashedPassword = await hashPassword(password);
  const permissionsStr = permissions ? JSON.stringify(permissions) : null;

  const result = await c.env.DB.prepare(
    "INSERT INTO users (username, hashed_password, role, permissions, is_active) VALUES (?, ?, ?, ?, 1)"
  )
    .bind(username, hashedPassword, role, permissionsStr)
    .run();

  return c.json(
    {
      id: result.meta.last_row_id,
      username,
      role,
      permissions,
      is_active: 1,
    },
    201
  );
};

usersRouter.post("/", createUserHandler);
usersRouter.post("", createUserHandler);

usersRouter.put("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const userId = Number(c.req.param("id"));
  const body = await c.req.json();

  const user = (await c.env.DB.prepare("SELECT * FROM users WHERE id = ?")
    .bind(userId)
    .first()) as unknown as UserRecord | null;

  if (!user) {
    return c.json({ detail: "Usuario no encontrado." }, 404);
  }

  if (userId === payload.id && body.role && body.role !== "ADMIN") {
    return c.json({ detail: "No puedes revocar tus propios privilegios de Administrador." }, 400);
  }

  if (userId === 1 && body.role && body.role !== "ADMIN") {
    return c.json({ detail: "No se puede cambiar el rol del Administrador principal." }, 400);
  }

  let newUsername = body.username || user.username;
  let newRole = body.role || user.role;
  let newPermissions =
    body.permissions !== undefined
      ? JSON.stringify(body.permissions)
      : user.permissions;
  let newHashedPassword = user.hashed_password;

  if (body.password) {
    if (String(body.password).length < 4) {
      return c.json({ detail: "La contraseña debe tener al menos 4 caracteres." }, 400);
    }
    newHashedPassword = await hashPassword(body.password);
  }

  if (body.username && body.username !== user.username) {
    const existing = await c.env.DB.prepare(
      "SELECT id FROM users WHERE username = ? AND id != ?"
    )
      .bind(body.username, userId)
      .first();

    if (existing) {
      return c.json({ detail: "El nombre de usuario ya está ocupado." }, 400);
    }
  }

  await c.env.DB.prepare(
    "UPDATE users SET username = ?, hashed_password = ?, role = ?, permissions = ? WHERE id = ?"
  )
    .bind(newUsername, newHashedPassword, newRole, newPermissions, userId)
    .run();

  return c.json({
    id: userId,
    username: newUsername,
    role: newRole,
    permissions: newPermissions ? JSON.parse(newPermissions) : null,
    is_active: user.is_active,
  });
});

usersRouter.delete("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const userId = Number(c.req.param("id"));

  if (userId === 1) {
    return c.json({ detail: "No se puede eliminar el usuario Administrador principal del sistema." }, 400);
  }

  if (userId === payload.id) {
    return c.json({ detail: "No puedes eliminar tu propio usuario en sesión activa." }, 400);
  }

  await c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId).run();
  return c.body(null, 204);
});