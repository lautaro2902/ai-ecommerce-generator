import { NextResponse } from "next/server";

// Fuerza runtime Node (por si en algún momento usamos cosas de Node)
export const runtime = "nodejs";

// Leé las variables desde .env.local
const NANO_API_KEY = process.env.NANO_BANANA_API_KEY;
const NANO_API_URL =
  process.env.NANO_BANANA_API_URL ||
  "https://api.tu-proveedor-nanobanana.com/v1/img2img"; // 👈 CAMBIAR por el endpoint correcto

export async function POST(req: Request) {
  try {
    const form = await req.formData();

    const name = (form.get("name") as string) || "";
    const description = (form.get("description") as string) || "";
    const audience = (form.get("targetAudience") as string) || "";

    // hasta 3 imágenes de referencia
    const referenceFiles = form.getAll("referenceImages") as File[];

    console.log("nano-images: files recibidos =>", referenceFiles.length);

    if (!referenceFiles || referenceFiles.length === 0) {
      return NextResponse.json(
        {
          error:
            "Necesitás adjuntar al menos una imagen de referencia del producto.",
        },
        { status: 400 }
      );
    }

    if (!NANO_API_KEY) {
      console.error("nano-images: falta NANO_BANANA_API_KEY en .env.local");
      return NextResponse.json(
        { error: "Falta la API key de Nano Banana (NANO_BANANA_API_KEY)." },
        { status: 500 }
      );
    }

    if (!NANO_API_URL) {
      console.error("nano-images: falta NANO_BANANA_API_URL en .env.local");
      return NextResponse.json(
        { error: "Falta el endpoint de Nano Banana (NANO_BANANA_API_URL)." },
        { status: 500 }
      );
    }

    // 🔧 Construimos el FormData que va hacia Nano Banana
    const nanoForm = new FormData();

    // PROMPT BASE – podés tunear el estilo acá
    nanoForm.append(
      "prompt",
      `
Producto real: ${name || "[sin nombre]"}
Descripción: ${description || "[sin descripción]"}
Público: ${audience || "general"}

Quiero imágenes listas para ecommerce:

- mismo diseño y proporciones del producto real
- no cambiar la forma ni el tipo de producto
- NO agregar logos nuevos ni texto
- fondos limpios (blanco o interior minimalista)
- algunas tomas lifestyle (producto en uso real)
- iluminación realista tipo estudio

Estilo general: profesional, realista, pensado para fotos de tienda online.
    `.trim()
    );

    // Qué tanto cambia respecto a la imagen base
    // 0.2 = súper fiel, 0.35 = balanceado, 0.6+ = más creativo
    nanoForm.append("strength", "0.35");

    // Tamaño – ajustá según lo que soporte la API
    nanoForm.append("width", "1024");
    nanoForm.append("height", "1024");

    // Adjuntamos hasta 3 imágenes. IMPORTANTE:
    // La mayoría de APIs aceptan el campo tipo "images" o "image".
    // Si tu doc dice otra cosa (p.ej. "input_images[]"), CAMBIAR acá.
    for (const file of referenceFiles.slice(0, 3)) {
      nanoForm.append("images", file, file.name);
    }

    console.log(
      "nano-images: enviando a Nano Banana ->",
      NANO_API_URL,
      "con",
      referenceFiles.length,
      "imagenes"
    );

    // 🔌 Llamada a la API de Nano Banana
    const res = await fetch(NANO_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NANO_API_KEY}`,
        // NO seteamos Content-Type a mano porque fetch se encarga con FormData
      },
      body: nanoForm,
    });

    const rawText = await res.text();
    let data: any = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      // si no es JSON, dejamos rawText para debug
      data = { raw: rawText };
    }

    if (!res.ok) {
      console.error("Nano Banana respondió error:", {
        status: res.status,
        statusText: res.statusText,
        body: data,
      });

      return NextResponse.json(
        {
          error:
            (data && (data.message || data.error)) ||
            `Error desde Nano Banana (status ${res.status}). Revisar endpoint y parámetros.`,
        },
        { status: 500 }
      );
    }

    // Normalizamos: algunos devuelven { results: [...] }, otros { images: [...] }
    const images =
      data?.results ||
      data?.images ||
      data?.output ||
      data?.data ||
      data?.raw || // (en último caso, crudo)
      [];

    console.log("nano-images: imágenes recibidas =>", images.length);

    return NextResponse.json({ images });
  } catch (err: any) {
    console.error("nano-images server error:", err);

    return NextResponse.json(
      {
        error:
          err?.message ||
          "Error interno generando imágenes. Revisá la consola del servidor para más detalles.",
      },
      { status: 500 }
    );
  }
}
