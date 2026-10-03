import { Hono } from "hono";
import { verify } from "hono/jwt";
import { Bindings, Variables, DocumentRecord, JWTPayload } from "../types";
import { getB2Client, deleteFromB2, getSignedDownloadUrl } from "../lib/b2";

export const documentsRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

documentsRouter.use("*", async (c, next) => {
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

documentsRouter.get("/all", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT wd.*, w.first_name, w.last_name, w.cedula, u.username as uploader_username
     FROM worker_documents wd
     JOIN workers w ON wd.worker_id = w.id
     LEFT JOIN users u ON wd.uploaded_by = u.id
     ORDER BY wd.id DESC`
  ).all<any>();

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  const formatted = await Promise.all(
    results.map(async (doc) => {
      let fileUrl = "";
      try {
        fileUrl = await getSignedDownloadUrl(
          b2Client,
          c.env.B2_ENDPOINT,
          c.env.B2_BUCKET_NAME,
          doc.b2_key
        );
      } catch {}
      return {
        ...doc,
        file_path: fileUrl,
        uploader: { username: doc.uploader_username || "Sistema" },
      };
    })
  );

  return c.json(formatted);
});

documentsRouter.put("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const docId = Number(c.req.param("id"));
  const body = await c.req.json();

  const doc = await c.env.DB.prepare("SELECT * FROM worker_documents WHERE id = ?")
    .bind(docId)
    .first<DocumentRecord>();

  if (!doc) {
    return c.json({ detail: "Documento no encontrado." }, 404);
  }

  await c.env.DB.prepare(
    `UPDATE worker_documents SET 
      file_name = ?, category = ?, folder_number = ?, document_status = ?
     WHERE id = ?`
  )
    .bind(
      body.file_name ?? doc.file_name,
      body.category ?? doc.category,
      body.folder_number ?? doc.folder_number,
      body.document_status ?? doc.document_status,
      docId
    )
    .run();

  const updated = await c.env.DB.prepare(
    "SELECT * FROM worker_documents WHERE id = ?"
  )
    .bind(docId)
    .first<DocumentRecord>();

  return c.json(updated);
});

documentsRouter.delete("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const docId = Number(c.req.param("id"));
  const doc = await c.env.DB.prepare("SELECT * FROM worker_documents WHERE id = ?")
    .bind(docId)
    .first<DocumentRecord>();

  if (!doc) {
    return c.json({ detail: "Documento no encontrado." }, 404);
  }

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  try {
    await deleteFromB2(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      doc.b2_key
    );
  } catch {}

  await c.env.DB.prepare("DELETE FROM worker_documents WHERE id = ?")
    .bind(docId)
    .run();

  return c.body(null, 204);
});

documentsRouter.get("/:id/file", async (c) => {
  const docId = Number(c.req.param("id"));
  const doc = await c.env.DB.prepare("SELECT * FROM worker_documents WHERE id = ?")
    .bind(docId)
    .first<DocumentRecord>();

  if (!doc) {
    return c.json({ detail: "Documento no encontrado." }, 404);
  }

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  let signedUrl = "";
  try {
    signedUrl = await getSignedDownloadUrl(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      doc.b2_key
    );
  } catch {
    return c.json({ detail: "No se pudo firmar la descarga del archivo." }, 502);
  }

  const upstream = await fetch(signedUrl);

  if (!upstream.ok || !upstream.body) {
    return c.json({ detail: "El archivo no está disponible en el almacenamiento." }, 502);
  }

  const headers = new Headers({
    "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream",
    "Content-Disposition": `attachment; filename="${doc.file_name.replace(/["\\]/g, "")}"`,
    "Cache-Control": "private, max-age=0",
  });

  return new Response(upstream.body, { headers });
});