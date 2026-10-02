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
  existingCategories: string[]
): Promise<{ document_status: string; remarks: string }> {
  const systemPrompt = `Eres el Auditor de Control de Calidad de Archivo de Talento Humano del hospital.
Reglas de Auditoría:
1. Todo trabajador necesita: 'Cédula' y 'Contrato'.
2. 'ACTIVO' o 'VACACIONES' necesitan además: 'Seguro Social'.
3. 'EGRESADO' necesita además: 'Constancia'.
4. 'JUBILADO' o 'PENSIONADOS' necesitan además: 'Certificado'.
Criterios:
- 'COMPLETO': Si tiene todos los documentos.
- 'CRITICO': Si falta Cédula o Contrato.
- 'PENDIENTE': Si tiene Cédula y Contrato pero falta otro.
Responde estrictamente en JSON:
{
  "document_status": "COMPLETO" | "PENDIENTE" | "CRITICO",
  "remarks": "Texto descriptivo de lo que falta"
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
              existingCategories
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