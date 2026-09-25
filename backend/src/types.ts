export type Bindings = {
  DB: D1Database;
  B2_BUCKET_NAME: string;
  B2_ENDPOINT: string;
  B2_APPLICATION_KEY_ID: string;
  B2_APPLICATION_KEY: string;
  OPENROUTER_API_KEY: string;
  JWT_SECRET: string;
};

export type JWTPayload = {
  sub: string;
  id: number;
  role: string;
  exp: number;
};

export type Variables = {
  jwtPayload: JWTPayload;
};

export interface UserRecord {
  id: number;
  username: string;
  hashed_password: string;
  role: string;
  permissions: string | null;
  is_active: number;
  created_at: string;
}

export interface WorkerRecord {
  id: number;
  first_name: string;
  last_name: string;
  cedula: string;
  address: string | null;
  cargo: string | null;
  birth_date: string;
  phone: string | null;
  email: string | null;
  medical_history: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentRecord {
  id: number;
  worker_id: number;
  file_name: string;
  b2_key: string;
  category: string;
  folder_number: string | null;
  qr_code: string | null;
  document_status: string;
  uploaded_by: number | null;
  uploaded_at: string;
}