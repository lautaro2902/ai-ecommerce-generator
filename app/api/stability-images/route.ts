import { NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const name = (formData.get("name") as string) || "";
    const description = (formData.get("description") as string) || "";
    const targetAudience =
      (formData.get("targetAudience") as string) || "";

    const referenceFiles = formData.getAll("referenceImages") as File[];

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "Falta OPENAI_API_KEY en las variables de entorno." },
        { status: 500 }
      );
    }

    if (!referenceFiles.length) {
      return NextResponse.json(
        { error: "Tenés que subir al menos una imagen de referencia." },
        { status: 400 }
      );
    }

    // Usamos solo UNA imagen base (la primera) para no pasarnos del rate limit
    const baseFile = referenceFiles[0];

    // Definimos los “roles” de cada imagen del pack
    const roles = [
      {
        id: "hero",
        title: "Hero image",
        instructions: `
Single product, centered, on a clean white background.
Slight soft shadow under the product.
Camera at eye level. This is the main banner image.
`,
      },
      {
        id: "angle",
        title: "45-degree catalog view",
        instructions: `
Product shown at a 30–45 degree angle so we can see depth and shape.
Clean white or very light neutral background.
Looks like a classic ecommerce catalog photo.
`,
      },
      {
        id: "detail",
        title: "Close-up detail",
        instructions: `
Very close-up shot of the most important functional part of the product
(nozzle, buttons, textures, materials, connectors, etc.).
Background blurred. The goal is to highlight quality and details.
`,
      },
      {
        id: "lifestyle",
        title: "Lifestyle in use",
        instructions: `
Product being used in a realistic home context that makes sense for this item
(kitchen, bathroom, garage, laundry room, garden, etc. depending on the product).
Natural light, realistic environment, but the product is still clearly visible
and remains the main subject.
`,
      },
    ];

    const baseProductBlock = `
Product name: ${name || "Unnamed product"}
Product description (may be in another language): ${
      description || "No extra description provided."
    }
Target audience: ${targetAudience || "General audience"}

Use the uploaded photo as GROUND TRUTH for the product:
- Keep the same product type, shape, colors and materials.
- Do NOT turn it into a different kind of product.
- No fantasy or cartoon style.
`.trim();

    const images: string[] = [];
    let lastError: any = null;

    for (const role of roles) {
      try {
        const prompt = `
You are generating ONE SINGLE ecommerce product image (not a collage, not a grid).

Role: ${role.title}.

${baseProductBlock}

Specific instructions for this image:
${role.instructions}

Rules:
- Only ONE composition in this image.
- No multiple panels, no 2x2 grids, no picture-in-picture.
- Product must always be the main subject.
- Ultra realistic, sharp, professional studio or realistic lighting depending on the role.
- No extra text or logos added in the picture.
`.trim();

        const result = await client.images.edit({
          model: "gpt-image-1.5",
          image: baseFile,
          prompt,
          n: 1,
          size: "1024x1024",
          output_format: "png",
          quality: "high",
        });

        const b64 = result.data?.[0]?.b64_json;
        if (b64) {
          images.push(`data:image/png;base64,${b64}`);
        }
      } catch (err: any) {
        console.error(`Error generating ${role.id} image:`, err?.response?.data || err);
        lastError = err;
        // Si hay un 429 o similar, cortamos el loop
        if (err?.response?.status === 429) break;
      }
    }

    if (!images.length) {
      const message =
        lastError?.response?.data?.error?.message ||
        lastError?.message ||
        "No se pudo generar ninguna imagen. Revisá tu API key, billing y rate limits.";
      return NextResponse.json({ error: message }, { status: 500 });
    }

    // Devolvemos las imágenes que sí se pudieron generar
    return NextResponse.json({ images });
  } catch (err: any) {
    console.error("Error generando imágenes con OpenAI:", err);
    const message =
      err?.response?.data?.error?.message ||
      err?.message ||
      "Error interno generando imágenes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
