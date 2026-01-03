"use client";

import { useState } from "react";

type GeneratedCopy = {
  h2: string;
  shortDescription: string;
  benefits?: string[];
  features?: string[];
};

export default function Home() {
  // ------- LOGIN SÚPER SIMPLE -------
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // ------- FORM DATA -------
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [brandTone, setBrandTone] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [materials, setMaterials] = useState("");

  // ------- TEXT COPY -------
  const [copy, setCopy] = useState<GeneratedCopy | null>(null);
  const [loadingCopy, setLoadingCopy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  // ------- IMAGES -------
  const [referenceImages, setReferenceImages] = useState<File[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // ----------------------------
  // GENERAR TEXTOS
  // ----------------------------
  async function handleGenerateCopy() {
    try {
      setLoadingCopy(true);
      setCopyError(null);
      setCopy(null);

      const res = await fetch("/api/generate-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          name,
          description,
          targetAudience,
          brandTone,
          dimensions,
          materials,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Error al llamar a la API de textos");
      }

      setCopy(data);
    } catch (e: any) {
      console.error(e);
      setCopyError(
        e?.message ||
          "Hubo un problema generando los textos. Probá nuevamente."
      );
    } finally {
      setLoadingCopy(false);
    }
  }

  // ----------------------------
  // GENERAR IMÁGENES
  // ----------------------------
  async function handleGenerateImages() {
    try {
      setLoadingImages(true);
      setImageError(null);
      setImages([]);

      const formData = new FormData();

      formData.append("name", name);
      formData.append("description", description);
      formData.append("targetAudience", targetAudience);

      referenceImages.forEach((file) => {
        formData.append("referenceImages", file);
      });

      const res = await fetch("/api/stability-images", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Error generando imágenes");
      }

      setImages(data.images || []);
    } catch (err: any) {
      console.error(err);
      setImageError(
        err?.message ||
          "Hubo un problema generando las imágenes. Probá nuevamente."
      );
    } finally {
      setLoadingImages(false);
    }
  }

  // ----------------------------
  // LOGIN GATE
  // ----------------------------
  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl p-6 space-y-5 backdrop-blur">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Milgenial Content Generator
            </h1>
            <p className="text-sm text-slate-400">
              Acceso restringido. Ingresá la clave para continuar.
            </p>
          </div>

          <LoginForm
            onSuccess={() => {
              setIsLoggedIn(true);
              setLoginError(null);
            }}
            onError={(msg) => setLoginError(msg)}
          />

          {loginError && (
            <p className="text-xs text-red-400 text-center">{loginError}</p>
          )}

          <p className="text-[11px] text-slate-500 text-center">
            Tip: podés cambiar la clave con{" "}
            <span className="font-mono text-slate-300">
              NEXT_PUBLIC_APP_PASSWORD
            </span>{" "}
            en tu <span className="font-mono">.env</span>.
          </p>
        </div>
      </main>
    );
  }

  // ----------------------------
  // UI PRINCIPAL
  // ----------------------------
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <header className="border-b border-slate-800/60 bg-slate-950/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-emerald-500/10 border border-emerald-400/40 flex items-center justify-center text-emerald-300 text-xl">
              ⚙️
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Milgenial Content Generator
              </h1>
              <p className="text-xs text-slate-400">
                Imágenes + textos para tus landings en minutos
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500">
            Beta privada · Milgenial
          </span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* FORM + RESULTADOS */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">
          {/* --- FORM --- */}
          <div className="space-y-5 bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              Configuración del producto
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/40">
                input
              </span>
            </h2>

            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Link del producto (opcional)
                </span>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="https://proveedor.com/producto..."
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Nombre del producto
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Ej: Hidrolavadora portátil 1800W"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Descripción base
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  rows={3}
                  placeholder="Contame brevemente qué hace y por qué es distinto..."
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">
                    Público objetivo
                  </span>
                  <input
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Ej: familias, amantes del orden..."
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">
                    Tono de marca
                  </span>
                  <input
                    value={brandTone}
                    onChange={(e) => setBrandTone(e.target.value)}
                    className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Ej: cercano, técnico, premium..."
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">
                    Medidas
                  </span>
                  <input
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Ej: 30 x 20 x 10 cm"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">
                    Materiales
                  </span>
                  <input
                    value={materials}
                    onChange={(e) => setMaterials(e.target.value)}
                    className="border border-slate-700 bg-slate-900/70 rounded-lg w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Plástico ABS, acero inoxidable..."
                  />
                </label>
              </div>

              {/* IMÁGENES DE REFERENCIA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    Imágenes de referencia (máx. 3)
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Ideal: fotos reales del proveedor
                  </span>
                </div>

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      setReferenceImages(files.slice(0, 3));
                    }}
                    className="border border-slate-700 bg-slate-900/70 rounded-lg px-3 py-2 text-xs text-slate-300 file:text-xs file:font-medium file:px-3 file:py-1 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-500/90 file:text-slate-950 hover:file:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />


                {referenceImages.length > 0 && (
                      <div className="flex gap-3 mt-3">
                        {referenceImages.map((file, idx) => {
                          const preview = URL.createObjectURL(file);
                          return (
                            <div
                              key={idx}
                              className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-700/80"
                            >
                              <img
                                src={preview}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

              </div>

              {/* BOTONES */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={handleGenerateCopy}
                  disabled={loadingCopy}
                  className="inline-flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  {loadingCopy ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
                      Generando textos…
                    </>
                  ) : (
                    <>Generar textos</>
                  )}
                </button>

                <button
                  onClick={handleGenerateImages}
                  disabled={loadingImages || referenceImages.length === 0}
                  className="inline-flex items-center justify-center gap-2 bg-sky-500 text-slate-950 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loadingImages ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
                      Generando imágenes…
                    </>
                  ) : (
                    <>Generar imágenes</>
                  )}
                </button>
              </div>

              {referenceImages.length === 0 && (
                <p className="text-[11px] text-amber-400/90">
                  Para mejores resultados visuales, subí al menos una foto real
                  del producto.
                </p>
              )}
            </div>
          </div>

          {/* --- RESULTADOS --- */}
          <div className="space-y-5">
            {/* TEXTOS */}
            <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  Textos generados
                </h2>
                {loadingCopy && (
                  <span className="text-[11px] text-slate-400">
                    Preparando copy…
                  </span>
                )}
              </div>

              {copyError && (
                <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/60 rounded-lg px-3 py-2">
                  {copyError}
                </p>
              )}

              {!copy && !loadingCopy && !copyError && (
                <p className="text-xs text-slate-500">
                  Todavía no generaste textos. Completá los datos del producto y
                  hacé clic en <span className="font-medium">“Generar textos”</span>.
                </p>
              )}

              {loadingCopy && (
                <div className="space-y-3">
                  <div className="h-4 w-3/4 bg-slate-800/80 rounded animate-pulse" />
                  <div className="h-3 w-full bg-slate-800/80 rounded animate-pulse" />
                  <div className="h-3 w-5/6 bg-slate-800/80 rounded animate-pulse" />
                  <div className="h-3 w-2/3 bg-slate-800/80 rounded animate-pulse" />
                </div>
              )}

              {copy && !loadingCopy && (
                <div className="space-y-3 text-sm">
                  <h3 className="text-base font-bold text-slate-50">
                    {copy.h2}
                  </h3>

                  <p className="text-slate-300">{copy.shortDescription}</p>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-300">
                      Beneficios principales
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {copy.benefits?.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-300">
                      Características / detalles
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {copy.features?.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* IMÁGENES */}
            <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  Imágenes generadas
                </h2>
                {loadingImages && (
                  <span className="text-[11px] text-slate-400">
                    Esto puede tardar unos segundos…
                  </span>
                )}
              </div>

              {imageError && (
                <p className="text-xs text-red-400 bg-red-950/40 border border-red-900/60 rounded-lg px-3 py-2">
                  {imageError}
                </p>
              )}

              {loadingImages && (
                <div className="space-y-3">
                  <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-1 w-1/2 bg-sky-500 animate-pulse" />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Generando variaciones en distintos ángulos y contextos…
                  </p>
                </div>
              )}

              {!images.length && !loadingImages && !imageError && (
                <p className="text-xs text-slate-500">
                  Todavía no generaste imágenes. Subí al menos una foto de
                  referencia y hacé clic en{" "}
                  <span className="font-medium">“Generar imágenes”</span>.
                </p>
              )}

              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 mt-2">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className="relative rounded-xl overflow-hidden border border-slate-800/80 bg-slate-900"
                    >
                      <img
                        src={img}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

// ----------------------------
// COMPONENTE LoginForm
// ----------------------------
type LoginFormProps = {
  onSuccess: () => void;
  onError: (msg: string) => void;
};

function LoginForm({ onSuccess, onError }: LoginFormProps) {
  const [password, setPassword] = useState("");

  const SECRET = process.env.NEXT_PUBLIC_APP_PASSWORD || "milgenial-2026";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password === SECRET) {
      onSuccess();
    } else {
      onError("Clave incorrecta.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-slate-300">
          Clave de acceso
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full border border-slate-700 bg-slate-900/70 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
      <button
        type="submit"
        className="w-full bg-emerald-500 text-slate-950 text-sm font-medium py-2.5 rounded-lg hover:bg-emerald-400 transition-colors"
      >
        Entrar
      </button>
    </form>
  );
}
