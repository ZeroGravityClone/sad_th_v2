import { Hono } from "hono";
import { cors } from "hono/cors";
import { Bindings, Variables } from "./types";
import { authRouter } from "./routes/auth";
import { usersRouter } from "./routes/users";
import { workersRouter } from "./routes/workers";
import { documentsRouter } from "./routes/documents";
import { backupRouter } from "./routes/backup";

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use("*", cors());

app.route("/auth", authRouter);
app.route("/users", usersRouter);
app.route("/workers", workersRouter);
app.route("/documents", documentsRouter);
app.route("/admin", backupRouter);

app.get("/", (c) => {
  return c.json({
    status: "online",
    system: "SAD-TH v2 API",
    architecture: "Cloudflare Workers + D1 + Backblaze B2 + OpenRouter Vision",
  });
});

export default app;