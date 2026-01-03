import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type LandingCopy = {
  h2: string;
  shortDescription: string;
  benefits: string[];
  features: string[];
  linkFetchFailed?: boolean;
};

function stripHtml(html: string): string {
  // sacamos scripts y styles
  let text = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  text = text.replace(/<style[\s\S]*?<\/style>/gi, "");
  // sacamos todas las tags
  text = text.replace(/<[^>]+>/g, " ");
  // espacios de más
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      url,
      name,
      description,
      targetAudience,
      brandTone,
      dimensions,
      materials,
    } = body as {
      url?: string;
      name?: string;
      description?: string;
      targetAudience?: string;
      brandTone?: string;
      dimensions?: string;
      materials?: string;
    };

    let linkText = "";
    let linkFetchFailed = false;

    if (url) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const html = await res.text();
          const clean = stripHtml(html);
          // nos quedamos con un recorte razonable para el prompt
          linkText = clean.slice(0, 5000);
        } else {
          linkFetchFailed = true;
        }
      } catch (e) {
        console.error("Error al leer URL del producto:", e);
        linkFetchFailed = true;
      }
    }

    const systemPrompt = `
Sos un copywriter especializado en ecommerce (Shopify, MercadoLibre, etc.).
Tu tarea es crear copys simples y claros para una landing de producto.

Devolvé SIEMPRE un JSON con este formato EXACTO:

{
  "h2": "texto",
  "shortDescription": "texto",
  "benefits": ["...", "...", "..."],
  "features": ["...", "...", "..."]
}

Reglas:
- Español neutro, directo y profesional (no muy florido).
- No inventes datos técnicos si no están claros; poné placeholders tipo "[completar]" donde falte info.
- Beneficios: 3 a 5 bullets centrados en el usuario (qué gana, qué problema resuelve).
- Características: 4 a 7 bullets más técnicos (material, medidas, usos, compatibilidades).
- No incluyas nada fuera del JSON.
`;

    const userPrompt = `
Datos que tengo del producto:

Nombre: ${name || "NO ESPECIFICADO"}
Descripción base: ${description || "NO ESPECIFICADA"}
Público objetivo: ${targetAudience || "NO ESPECIFICADO"}
Estilo de marca: ${brandTone || "cercano y profesional"}
Medidas: ${dimensions || "NO ESPECIFICADAS"}
Materiales / composición: ${materials || "NO ESPECIFICADOS"}

Texto que pude extraer de la URL (si hay):
${linkText || "[sin texto legible o sin URL]"}

IMPORTANTE:
- Si faltan medidas, dejá un bullet en características con: "Medidas: [completar]".
- Si faltan materiales, dejá un bullet en características con: "Materiales: [completar]".
- Los textos deben quedar listos para pegar en una landing de producto.
`;

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini", // podés cambiar a gpt-5.2-mini si querés
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      return NextResponse.json(
        { error: "La IA no devolvió contenido para los textos." },
        { status: 500 }
      );
    }

    let parsed: LandingCopy;
    try {
      parsed = JSON.parse(content) as LandingCopy;
    } catch (e) {
      console.error("Error parseando JSON de la IA:", content);
      return NextResponse.json(
        {
          error:
            "No se pudo interpretar la respuesta de la IA. Revisá el prompt del backend.",
        },
        { status: 500 }
      );
    }

    // aseguramos defaults mínimos
    parsed.benefits = parsed.benefits || [];
    parsed.features = parsed.features || [];

    return NextResponse.json({
      ...parsed,
      linkFetchFailed,
    });
  } catch (error: any) {
    console.error("Error en /api/generate-copy:", error);
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Error inesperado generando los textos. Revisá tu API key y la configuración del backend.",
      },
      { status: 500 }
    );
  }
}
