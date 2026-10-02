export async function analyzeWithVision(
  apiKey: string,
  base64Image: string,
  mimeType: string = "image/jpeg"
): Promise<Record<string, any>> {
  const systemPrompt = `Eres el registrador automático inteligente de Talento Humano del hospital.
Tu tarea es analizar visualmente la imagen de la planilla o documento y extraer la información en un JSON estricto:
{
  "first_name": "Nombres extraídos",
  "last_name": "Apellidos extraídos",
  "cedula": "Cédula de identidad (ej: V-12345678)",
  "address": "Dirección o null",
  "cargo": "Cargo laboral exacto de la línea CARGO: o null",
  "birth_date": "Fecha importante en formato YYYY-MM-DD",
  "phone": "Teléfono o null",
  "email": "Correo electrónico real del documento o null",
  "category": "Cédula, Contrato, Constancia, Certificado, Título, Seguro Social u Otros",
  "suggested_title": "Título descriptivo corto",
  "has_signature": "true si el documento contiene firmas manuscritas o sellos visibles, false en caso contrario",
  "remarks": "Observaciones breves"
}
has_signature debe devolver true o false según se haya detectado firmas o sellos en el documento.
Solo devuelve el JSON sin explicaciones ni markdown.`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://sad-th-v2.pages.dev",
        "X-Title": "SAD-TH v2 Hospital System",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extrae los datos estructurados de este documento:",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Error en OpenRouter Vision: ${response.status} - ${errorText}`);
  }

  const result: any = await response.json();
  const content = result.choices?.[0]?.message?.content;
  return content ? JSON.parse(content) : {};
}

export async function auditWithAI(
  apiKey: string,
  workStatus: string,
  documentList: { categoria: string; nombre_archivo: string }[]
): Promise<{ document_status: string; remarks: string }> {
  const systemPrompt = `Eres el Auditor de Control de Calidad de Archivo de Talento Humano del hospital.
Recibirás el estatus laboral y la lista de documentos digitalizados. Cada documento trae "categoria" y "nombre_archivo". Evalúa cada documento según su categoría O su nombre de archivo, de forma flexible y semántica.

REGLAS DE RECONOCIMIENTO DE DOCUMENTOS (evaluando categoría o nombre de archivo):
- CÉDULA: Válido si la categoría o el nombre del archivo contiene "cédula", "cedula", "ci", "c.i", "identidad", "dni".
- CONTRATO: Válido si contiene "contrato", "contrato de trabajo", "indefinido", "nombramiento", "ingreso".
- SEGURO SOCIAL: Válido si contiene "seguro", "seguro social", "ivss", "seguro social paula", "constancia ivss".
- CONSTANCIA: Válido si contiene "constancia", "constancia de egreso", "carta de trabajo", "retiro".
- CERTIFICADO: Válido si contiene "certificado", "jubilación", "jubilado", "pensión", "resolución".
Ignora mayúsculas, minúsculas y acentos al comparar. Un documento puede valer para más de una regla; contabilízalo para la que se necesite.

CRITERIOS ESTRICTOS DE CALIFICACIÓN:
- Si el trabajador es 'ACTIVO' o 'VACACIONES': Requiere Cédula + Contrato + Seguro Social. Si los 3 están presentes (sin importar si la categoría dice 'Otros' pero el nombre del archivo lo identifica), la calificación DEBE SER OBLIGATORIAMENTE "COMPLETO".
- Si el trabajador es 'EGRESADO': Requiere Cédula + Contrato + Constancia. Si los 3 están presentes, la calificación DEBE SER OBLIGATORIAMENTE "COMPLETO".
- Si el trabajador es 'JUBILADO': Requiere Cédula + Contrato + Certificado. Si los 3 están presentes, la calificación DEBE SER OBLIGATORIAMENTE "COMPLETO".
- 'CRITICO': Si falta la Cédula o el Contrato, sin importar el estatus.
- 'PENDIENTE': Si tiene Cédula y Contrato pero le falta algún tercer documento requerido para su estatus.
- Nunca califiques como "COMPLETO" si falta alguno de los documentos requeridos para el estatus.

OBSERVACIONES DETALLADAS (remarks):
- Si el estatus es "COMPLETO", genera un texto afirmativo: "Expediente completo y verificado. Cuenta con Cédula, Contrato y Seguro Social digitalizados conforme a norma." Para EGRESADO sustituye "Seguro Social" por "Constancia" y para JUBILADO por "Certificado".
- Si falta algún documento, especifica con exactitud cuál o cuáles faltan y sugiere al personal archivarlo.

Salida estricta en JSON, sin explicaciones ni markdown:
{
  "document_status": "COMPLETO" | "PENDIENTE" | "CRITICO",
  "remarks": "Texto detallado"
}`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://sad-th-v2.pages.dev",
        "X-Title": "SAD-TH v2 Hospital System",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Estatus Laboral: ${workStatus}\nDocumentos digitalizados: ${JSON.stringify(
              documentList
            )}`,
          },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
    }
  );

  if (!response.ok) {
    return {
      document_status: "PENDIENTE",
      remarks: "No se pudo realizar la auditoría automática.",
    };
  }

  const result: any = await response.json();
  const content = result.choices?.[0]?.message?.content;
  return content
    ? JSON.parse(content)
    : { document_status: "PENDIENTE", remarks: "Auditoría realizada." };
}