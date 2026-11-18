import { Hono, Context } from "hono";
import { verify } from "hono/jwt";
import { Bindings, Variables, WorkerRecord, DocumentRecord, JWTPayload } from "../types";
import { getB2Client, uploadToB2, getSignedDownloadUrl } from "../lib/b2";
import { analyzeWithVision, auditWithAI } from "../lib/groq";

type AppContext = Context<{ Bindings: Bindings; Variables: Variables }>;

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export const workersRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

workersRouter.use(async (c, next) => {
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

const getWorkersHandler = async (c: AppContext) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM workers ORDER BY id DESC"
  ).all();
  return c.json(results as unknown as WorkerRecord[]);
};

workersRouter.get("/", getWorkersHandler);
workersRouter.get("", getWorkersHandler);

const NAME_PATTERN = /^[\p{L}][\p{L}\s'-]*$/u;
const CEDULA_PATTERN = /^[VEJ]-\d{5,10}$/;
const PHONE_PATTERN = /^\d{7,15}$/;

const getNameError = (label: string, value: unknown): string | null => {
  if (typeof value !== "string" || !value.trim()) return `${label} son obligatorios.`;
  const clean = value.trim();
  if (clean.length > 80) return `${label} no pueden superar los 80 caracteres.`;
  if (!NAME_PATTERN.test(clean)) return `${label} solo pueden contener letras, espacios, apóstrofes o guiones.`;
  return null;
};

const getCedulaError = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.trim()) return "La Cédula es obligatoria.";
  if (!CEDULA_PATTERN.test(value.trim().toUpperCase())) {
    return "Cédula inválida: use el prefijo V-, E- o J- seguido de 5 a 10 números (ej: V-12345678).";
  }
  return null;
};

const getPhoneError = (value: unknown): string | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !PHONE_PATTERN.test(value.trim())) {
    return "El Teléfono solo puede contener entre 7 y 15 números (sin letras).";
  }
  return null;
};

const sanitizeAiName = (value: unknown, fallback: string): string => {
  const clean = String(value ?? "")
    .trim()
    .replace(/[^\p{L}\s'-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return NAME_PATTERN.test(clean) ? clean : fallback;
};

const createWorkerHandler = async (c: AppContext) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const body = await c.req.json();
  const {
    first_name,
    last_name,
    cedula,
    address = null,
    cargo = null,
    birth_date,
    phone = null,
    email = null,
    medical_history = null,
  } = body;

  if (!first_name || !last_name || !cedula || !birth_date) {
    return c.json({ detail: "Faltan campos obligatorios." }, 400);
  }

  const firstNameError = getNameError("Los Nombres", first_name);
  if (firstNameError) return c.json({ detail: firstNameError }, 400);
  const lastNameError = getNameError("Los Apellidos", last_name);
  if (lastNameError) return c.json({ detail: lastNameError }, 400);
  const cedulaError = getCedulaError(cedula);
  if (cedulaError) return c.json({ detail: cedulaError }, 400);
  const phoneError = getPhoneError(phone);
  if (phoneError) return c.json({ detail: phoneError }, 400);

  const cleanFirstName = String(first_name).trim();
  const cleanLastName = String(last_name).trim();
  const cleanCedula = String(cedula).trim().toUpperCase();
  const cleanPhone =
    phone === null || phone === undefined || phone === ""
      ? null
      : String(phone).trim();

  const existing = await c.env.DB.prepare(
    "SELECT id FROM workers WHERE cedula = ?"
  )
    .bind(cleanCedula)
    .first();

  if (existing) {
    return c.json(
      { detail: "Ya existe un expediente registrado con esa Cédula." },
      400
    );
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO workers (first_name, last_name, cedula, address, cargo, birth_date, phone, email, medical_history)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      cleanFirstName,
      cleanLastName,
      cleanCedula,
      address,
      cargo,
      birth_date,
      cleanPhone,
      email,
      medical_history
    )
    .run();

  const newWorker = (await c.env.DB.prepare(
    "SELECT * FROM workers WHERE id = ?"
  )
    .bind(result.meta.last_row_id)
    .first()) as unknown as WorkerRecord;

  return c.json(newWorker, 201);
};

workersRouter.post("/", createWorkerHandler);
workersRouter.post("", createWorkerHandler);

workersRouter.put("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const workerId = Number(c.req.param("id"));
  const body = await c.req.json();

  const worker = (await c.env.DB.prepare("SELECT * FROM workers WHERE id = ?")
    .bind(workerId)
    .first()) as unknown as WorkerRecord;

  if (!worker) {
    return c.json({ detail: "Expediente no encontrado." }, 404);
  }

  const nextFirstName =
    body.first_name !== undefined && body.first_name !== null
      ? String(body.first_name).trim()
      : worker.first_name;
  if (nextFirstName !== worker.first_name) {
    const nameError = getNameError("Los Nombres", nextFirstName);
    if (nameError) return c.json({ detail: nameError }, 400);
  }

  const nextLastName =
    body.last_name !== undefined && body.last_name !== null
      ? String(body.last_name).trim()
      : worker.last_name;
  if (nextLastName !== worker.last_name) {
    const nameError = getNameError("Los Apellidos", nextLastName);
    if (nameError) return c.json({ detail: nameError }, 400);
  }

  const rawCedula =
    body.cedula !== undefined && body.cedula !== null
      ? String(body.cedula).trim()
      : worker.cedula;
  const cedulaChanged = rawCedula !== worker.cedula;
  if (cedulaChanged && !CEDULA_PATTERN.test(rawCedula.toUpperCase())) {
    return c.json(
      {
        detail:
          "Cédula inválida: use el prefijo V-, E- o J- seguido de 5 a 10 números (ej: V-12345678).",
      },
      400
    );
  }
  const cedulaToStore = CEDULA_PATTERN.test(rawCedula.toUpperCase())
    ? rawCedula.toUpperCase()
    : rawCedula;

  const normalizePhoneValue = (value: unknown): string | null =>
    value === null || value === undefined || value === ""
      ? null
      : String(value).trim();
  const nextPhone =
    body.phone !== undefined ? normalizePhoneValue(body.phone) : worker.phone;
  if (nextPhone !== normalizePhoneValue(worker.phone)) {
    const phoneError = getPhoneError(nextPhone);
    if (phoneError) return c.json({ detail: phoneError }, 400);
  }

  if (cedulaToStore !== worker.cedula) {
    const existing = await c.env.DB.prepare(
      "SELECT id FROM workers WHERE cedula = ? AND id != ?"
    )
      .bind(cedulaToStore, workerId)
      .first();

    if (existing) {
      return c.json({ detail: "La Cédula indicada ya pertenece a otro trabajador." }, 400);
    }
  }

  await c.env.DB.prepare(
    `UPDATE workers SET 
      first_name = ?, last_name = ?, cedula = ?, address = ?, 
      cargo = ?, birth_date = ?, phone = ?, email = ?, 
      medical_history = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      nextFirstName,
      nextLastName,
      cedulaToStore,
      body.address ?? worker.address,
      body.cargo ?? worker.cargo,
      body.birth_date ?? worker.birth_date,
      nextPhone,
      body.email ?? worker.email,
      body.medical_history ?? worker.medical_history,
      workerId
    )
    .run();

  const updated = (await c.env.DB.prepare(
    "SELECT * FROM workers WHERE id = ?"
  )
    .bind(workerId)
    .first()) as unknown as WorkerRecord;

  return c.json(updated);
});

workersRouter.delete("/:id", async (c) => {
  const payload = c.get("jwtPayload");
  if (payload.role !== "ADMIN") {
    return c.json({ detail: "Permisos insuficientes." }, 403);
  }

  const workerId = Number(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM workers WHERE id = ?").bind(workerId).run();
  return c.body(null, 204);
});

workersRouter.get("/:workerId/documents", async (c) => {
  const workerId = Number(c.req.param("workerId"));
  const { results } = await c.env.DB.prepare(
    `SELECT wd.*, u.username as uploader_username 
     FROM worker_documents wd 
     LEFT JOIN users u ON wd.uploaded_by = u.id 
     WHERE wd.worker_id = ? 
     ORDER BY wd.id DESC`
  )
    .bind(workerId)
    .all();

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  const formatted = await Promise.all(
    (results as any[]).map(async (doc) => {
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

const uploadWorkerDocHandler = async (c: AppContext) => {
  const payload = c.get("jwtPayload");
  const workerId = Number(c.req.param("workerId"));
  const formData = await c.req.parseBody();
  const file = formData.file;

  if (!file || !(file instanceof File)) {
    return c.json({ detail: "Archivo requerido." }, 400);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return c.json({ detail: "El archivo excede el tamaño máximo permitido de 15 MB." }, 400);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return c.json({ detail: "Formato no permitido. Solo se aceptan PDFs e imágenes (JPG, PNG, WebP)." }, 400);
  }

  const description = String(formData.description || formData.file_name || file.name);
  const category = String(formData.category || "Otros");
  const folderNumber = String(formData.folder_number || "S/N");
  const qrCode = String(formData.qr_code || "");
  const docStatus = String(formData.document_status || "digitalizado");

  const timestamp = Date.now();
  const b2Key = `${workerId}_${timestamp}_${file.name.replace(/\s+/g, "_")}`;
  const arrayBuffer = await file.arrayBuffer();

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  try {
    await uploadToB2(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      b2Key,
      arrayBuffer,
      file.type || "application/octet-stream"
    );
  } catch {
    return c.json({ detail: "No se pudo subir el archivo al almacenamiento en la nube. Intente de nuevo." }, 500);
  }

  let newDoc: DocumentRecord | null = null;
  try {
    const result = await c.env.DB.prepare(
      `INSERT INTO worker_documents (worker_id, file_name, b2_key, category, folder_number, qr_code, document_status, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        workerId,
        description,
        b2Key,
        category,
        folderNumber,
        qrCode,
        docStatus,
        payload.id
      )
      .run();

    newDoc = (await c.env.DB.prepare(
      "SELECT * FROM worker_documents WHERE id = ?"
    )
      .bind(result.meta.last_row_id)
      .first()) as unknown as DocumentRecord;
  } catch {
    return c.json({ detail: "No se pudo registrar el documento en la base de datos." }, 500);
  }

  if (!newDoc) {
    return c.json({ detail: "No se pudo registrar el documento en la base de datos." }, 500);
  }

  let fileUrl = "";
  try {
    fileUrl = await getSignedDownloadUrl(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      b2Key
    );
  } catch {}

  return c.json({ ...newDoc, file_path: fileUrl }, 201);
};

workersRouter.post("/:workerId/documents", uploadWorkerDocHandler);
workersRouter.post("/:workerId/documents/", uploadWorkerDocHandler);

const uploadWorkerDocAutoHandler = async (c: AppContext) => {
  const payload = c.get("jwtPayload");
  const workerId = Number(c.req.param("workerId"));
  const modeParam = c.req.query("mode") || "fast";

  if (modeParam !== "fast" && modeParam !== "full") {
    return c.json({ detail: "Modo de análisis inválido. Debe ser 'fast' o 'full'." }, 400);
  }

  const formData = await c.req.parseBody();
  const file = formData.file;

  if (!file || !(file instanceof File)) {
    return c.json({ detail: "Archivo requerido." }, 400);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return c.json({ detail: "El archivo excede el tamaño máximo permitido de 15 MB." }, 400);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return c.json({ detail: "Formato no permitido. Solo se aceptan PDFs e imágenes (JPG, PNG, WebP)." }, 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);
  let binaryString = "";
  for (let i = 0; i < uint8Array.length; i++) {
    binaryString += String.fromCharCode(uint8Array[i]);
  }
  const base64 = btoa(binaryString);

  let aiData: Record<string, any> = {};
  try {
    aiData = await analyzeWithVision(c.env.OPENROUTER_API_KEY, base64, file.type);
  } catch (err) {
    if (modeParam === "full") {
      const message = err instanceof Error ? err.message : "Error desconocido";
      return c.json({ detail: `No se pudo analizar el documento con IA: ${message}` }, 502);
    }
  }

  const category = String(aiData.category || "Otros");
  const docTitle = String(aiData.suggested_title || file.name);
  const signatureDetected = String(aiData.has_signature ?? "").toLowerCase() === "true";
  const docStatus = signatureDetected ? "validado" : "digitalizado";
  const folderNumber = String(formData.folder_number || "S/N");
  const qrCode = String(formData.qr_code || "");

  const timestamp = Date.now();
  const b2Key = `${workerId}_${timestamp}_${file.name.replace(/\s+/g, "_")}`;

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  try {
    await uploadToB2(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      b2Key,
      arrayBuffer,
      file.type || "application/octet-stream"
    );
  } catch {
    return c.json({ detail: "No se pudo subir el archivo al almacenamiento en la nube. Intente de nuevo." }, 500);
  }

  let newDoc: DocumentRecord | null = null;
  try {
    const result = await c.env.DB.prepare(
      `INSERT INTO worker_documents (worker_id, file_name, b2_key, category, folder_number, qr_code, document_status, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        workerId,
        docTitle,
        b2Key,
        category,
        folderNumber,
        qrCode,
        docStatus,
        payload.id
      )
      .run();

    newDoc = (await c.env.DB.prepare(
      "SELECT * FROM worker_documents WHERE id = ?"
    )
      .bind(result.meta.last_row_id)
      .first()) as unknown as DocumentRecord;
  } catch {
    return c.json({ detail: "No se pudo registrar el documento en la base de datos." }, 500);
  }

  if (!newDoc) {
    return c.json({ detail: "No se pudo registrar el documento en la base de datos." }, 500);
  }

  let fileUrl = "";
  try {
    fileUrl = await getSignedDownloadUrl(
      b2Client,
      c.env.B2_ENDPOINT,
      c.env.B2_BUCKET_NAME,
      b2Key
    );
  } catch {}

  return c.json({ ...newDoc, file_path: fileUrl }, 201);
};

workersRouter.post("/:workerId/documents/auto", uploadWorkerDocAutoHandler);
workersRouter.post("/:workerId/documents/auto/", uploadWorkerDocAutoHandler);

workersRouter.post("/:id/audit", async (c) => {
  const workerId = Number(c.req.param("id"));
  const worker = (await c.env.DB.prepare("SELECT * FROM workers WHERE id = ?")
    .bind(workerId)
    .first()) as unknown as WorkerRecord;

  if (!worker) {
    return c.json({ detail: "Expediente no encontrado." }, 404);
  }

  const { results: docs } = await c.env.DB.prepare(
    "SELECT category, file_name FROM worker_documents WHERE worker_id = ?"
  )
    .bind(workerId)
    .all();

  const documentList = (docs as any[]).map((d) => ({
    categoria: d.category,
    nombre_archivo: d.file_name,
  }));

  let workStatus = "ACTIVO";
  const historyText = worker.medical_history || "";
  const match = historyText.match(/\[ESTADO:\s*([^\]]+)\]/);
  if (match) {
    workStatus = match[1].trim();
  }

  const auditResult = await auditWithAI(
    c.env.OPENROUTER_API_KEY,
    workStatus,
    documentList
  );

  const newNotes = `[ESTADO: ${workStatus}] [DOCS: ${auditResult.document_status}] - ${auditResult.remarks}`;

  await c.env.DB.prepare(
    "UPDATE workers SET medical_history = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(newNotes, workerId)
    .run();

  const updatedWorker = (await c.env.DB.prepare(
    "SELECT * FROM workers WHERE id = ?"
  )
    .bind(workerId)
    .first()) as unknown as WorkerRecord;

  return c.json(updatedWorker);
});

workersRouter.post("/auto-register", async (c) => {
  const payload = c.get("jwtPayload");
  const formData = await c.req.parseBody();
  const file = formData.file;

  if (!file || !(file instanceof File)) {
    return c.json({ detail: "Archivo requerido." }, 400);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return c.json({ detail: "El archivo excede el tamaño máximo permitido de 15 MB." }, 400);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return c.json({ detail: "Formato no permitido. Solo se aceptan PDFs e imágenes (JPG, PNG, WebP)." }, 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);
  let binaryString = "";
  for (let i = 0; i < uint8Array.length; i++) {
    binaryString += String.fromCharCode(uint8Array[i]);
  }
  const base64 = btoa(binaryString);

  const aiData = await analyzeWithVision(
    c.env.OPENROUTER_API_KEY,
    base64,
    file.type || "image/jpeg"
  );

  const firstName = sanitizeAiName(aiData.first_name, "Nombre");
  const lastName = sanitizeAiName(aiData.last_name, "Apellido");
  const normalizeAiCedula = (value: unknown): string | null => {
    const raw = String(value ?? "").trim().toUpperCase().replace(/\s+/g, "");
    const match = raw.match(/^(V|E|J)-?(\d{5,10})$/);
    if (match) return `${match[1]}-${match[2]}`;
    const digits = raw.replace(/\D+/g, "");
    if (digits.length >= 5 && digits.length <= 10) return `V-${digits}`;
    return null;
  };
  const cedula =
    normalizeAiCedula(aiData.cedula) ||
    `V-${Math.floor(10000000 + Math.random() * 20000000)}`;
  const cargo = aiData.cargo || "No especificado";
  const birthDate = aiData.birth_date || new Date().toISOString().split("T")[0];
  const email = aiData.email || null;
  const address = aiData.address || null;
  const category = aiData.category || "Otros";
  const docTitle = aiData.suggested_title || file.name;
  const remarks = aiData.remarks || "Expediente digitalizado automáticamente.";

  const existing = await c.env.DB.prepare("SELECT id FROM workers WHERE cedula = ?")
    .bind(cedula)
    .first();

  if (existing) {
    return c.json({ detail: `El trabajador con C.I. ${cedula} ya existe.` }, 400);
  }

  const formattedNotes = `[ESTADO: ACTIVO] [DOCS: PENDIENTE] - ${remarks}`;

  const workerResult = await c.env.DB.prepare(
    `INSERT INTO workers (first_name, last_name, cedula, address, cargo, birth_date, phone, email, medical_history)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      firstName,
      lastName,
      cedula,
      address,
      cargo,
      birthDate,
      null,
      email,
      formattedNotes
    )
    .run();

  const newWorkerId = Number(workerResult.meta.last_row_id);
  const timestamp = Date.now();
  const b2Key = `${newWorkerId}_${timestamp}_${file.name.replace(/\s+/g, "_")}`;

  const b2Client = getB2Client(
    c.env.B2_APPLICATION_KEY_ID,
    c.env.B2_APPLICATION_KEY
  );

  await uploadToB2(
    b2Client,
    c.env.B2_ENDPOINT,
    c.env.B2_BUCKET_NAME,
    b2Key,
    arrayBuffer,
    file.type || "application/octet-stream"
  );

  await c.env.DB.prepare(
    `INSERT INTO worker_documents (worker_id, file_name, b2_key, category, folder_number, qr_code, document_status, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      newWorkerId,
      docTitle,
      b2Key,
      category,
      "S/N",
      "",
      "digitalizado",
      payload.id
    )
    .run();

  const createdWorker = (await c.env.DB.prepare(
    "SELECT * FROM workers WHERE id = ?"
  )
    .bind(newWorkerId)
    .first()) as unknown as WorkerRecord;

  return c.json(
    {
      message: "Expediente digitalizado con IA con éxito.",
      worker: createdWorker,
      document: {
        title: docTitle,
        category,
        b2_key: b2Key,
      },
    },
    201
  );
});