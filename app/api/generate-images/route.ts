import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function fileToBase64(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return buffer.toString("base64");
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const name = (formData.get("name") as string) || "";
    const description = (formData.get("description") as string) || "";
    const targetAudience = (formData.get("targetAudience") as string) || "";
    const brandTone = (formData.get("brandTone") as string) || "";

    // hasta 3 imágenes
    const referenceFiles = formData.getAll("referenceImages") as File[];

    let visualSummary = "";

    //
    // 🔎 1 — ANALIZAMOS LAS IMÁGENES CON VISIÓN
    //
    if (referenceFiles.length > 0) {
      const visionMessages: any[] = [
        {
          role: "system",
          content:
            "Sos un experto analista de productos. Describí SOLO lo que realmente ves. No inventes nada.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analiza estas imágenes. 
              
QUÉ QUIERO:
- qué producto es exactamente
- forma
- proporciones
- materiales
- colores reales
- branding visible
- detalles que NO deben cambiar

NO INVENTES. Si no estás seguro, decí: 'no claro'.`,
            },
          ],
        },
      ];

      for (const file of referenceFiles) {
        const b64 = await fileToBase64(file);

        visionMessages[1].content.push({
          type: "image_url",
          image_url: { url: `data:image/jpeg;base64,${b64}` },
        });
      }

      const vision = await client.chat.completions.create({
        model: "gpt-4.1",
        messages: visionMessages,
      });

      visualSummary = vision.choices[0].message.content || "";
    }

    //
    // 🧠 2 — GENERAMOS PROMPTS CONDICIONADOS “DUROS”
    //
    const promptBuilder = `
Producto declarado:
${name}
${description}

Descripción visual detectada:
${visualSummary || "NO HUBO IMÁGENES O NO SE PUDO ANALIZAR"}

Público objetivo: ${targetAudience || "general"}
Tono de marca: ${brandTone || "moderno, ecommerce, limpio"}

Debes generar EXACTAMENTE este JSON:

[
 { "role": "hero_main", "label": "Hero principal", "prompt": "..." },
 { "role": "hero_variant", "label": "Hero alternativo", "prompt": "..." },
 { "role": "lifestyle_1", "label": "Lifestyle 1", "prompt": "..." },
 { "role": "lifestyle_2", "label": "Lifestyle 2", "prompt": "..." },
 { "role": "detail_1", "label": "Detalle 1", "prompt": "..." },
 { "role": "detail_2", "label": "Detalle 2", "prompt": "..." }
]

REGLAS IMPORTANTES:

- El producto DEBE coincidir CON PRECISIÓN con la descripción visual.
- No cambies forma, proporciones ni materiales si estaban claros.
- NO agregues logos que no existen.
- NO inventes funciones ni accesorios nuevos.
- Estilo ecommerce realista, iluminación natural, fondo limpio.
- Sin texto dentro de las imágenes.
`;

    const prompts = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Sos director de arte senior especializado en imágenes para ecommerce.",
        },
        { role: "user", content: promptBuilder },
      ],
    });

    const parsed = JSON.parse(prompts.choices[0].message.content || "{}");

    //
    // 🎨 3 — GENERAMOS 6 IMÁGENES
    //
    const results: any[] = [];

    // parsed es un objeto json, y queremos el array raíz
    const promptArray = Array.isArray(parsed) ? parsed : Object.values(parsed);

    for (const spec of promptArray) {
      const img = await client.images.generate({
        model: "gpt-image-1.5",
        prompt: `
REGLA CRÍTICA:
El producto debe coincidir EXACTAMENTE con:

${visualSummary || "(no había referencia visual disponible)"}

Prompt creativo:
${spec.prompt}
        `,
        n: 1,
        size: "1024x1024",
      });

      const b64 = img.data[0].b64_json;

      results.push({
        ...spec,
        imageDataUrl: `data:image/png;base64,${b64}`,
      });
    }

    return NextResponse.json({ images: results });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Error generando imágenes" },
      { status: 500 }
    );
  }
}
