import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ImageTask, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "50mb" }));

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "MY_GEMINI_API_KEY") {
    return null;
  }
  return key;
}

function createStandardClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function createImageBetaClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: "v1beta",
      timeout: 300_000,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : typeof err === "string" ? err : "Kesalahan tidak diketahui";
  const lower = rawMessage.toLowerCase();

  if (lower.includes("permission_denied") || lower.includes("403") || lower.includes("api_key_invalid")) {
    return {
      status: 403,
      message:
        "Kunci API ditolak atau belum valid untuk model berbayar. Silakan periksa atau pilih kunci API berbayar di panel Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Kuota API habis atau model ini memerlukan kunci API berbayar. Silakan pilih kunci API berbayar di panel Settings > Secrets.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: `Model atau resource tidak ditemukan pada server Gemini: ${rawMessage}`,
    };
  }
  if (lower.includes("invalid_argument") || lower.includes("400")) {
    return {
      status: 400,
      message: `Permintaan tidak valid: ${rawMessage}`,
    };
  }
  return {
    status: 500,
    message: `Gagal memproses permintaan Gemini API: ${rawMessage}`,
  };
}

app.post("/api/video/generate", async (req, res) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    res.status(401).json({
      error:
        "GEMINI_API_KEY belum tersedia. Tambahkan kunci API berbayar di panel Settings > Secrets untuk merender video dengan Gemini Omni Flash.",
    });
    return;
  }

  try {
    const {
      prompt,
      images,
      aspectRatio = "9:16",
      duration = "13s",
      resolution = "720p",
      previousInteractionId,
    } = req.body as {
      prompt?: string;
      images?: Array<{ data: string; mimeType: string }>;
      aspectRatio?: "9:16" | "16:9";
      duration?: string;
      resolution?: "360p" | "720p" | "1080p" | "4k";
      previousInteractionId?: string;
    };

    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: "Prompt video wajib diisi." });
      return;
    }

    const validAspectRatio = aspectRatio === "16:9" ? "16:9" : "9:16";
    const validResolution =
      resolution === "360p" || resolution === "1080p" || resolution === "4k" ? resolution : "720p";

    const ai = createStandardClient(apiKey);

    const inputContent: Array<
      | { type: "image"; mime_type: string; data: string }
      | { type: "text"; text: string }
    > = [];

    if (Array.isArray(images) && images.length > 0) {
      for (const img of images.slice(0, 6)) {
        if (img?.data) {
          inputContent.push({
            type: "image",
            mime_type: img.mimeType || "image/png",
            data: img.data,
          });
        }
      }
    }

    inputContent.push({
      type: "text",
      text: prompt.trim(),
    });

    const interaction = await ai.interactions.create(
      {
        model: "gemini-omni-1.2-flash",
        ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
        input: inputContent.length === 1 ? prompt.trim() : inputContent,
        background: false,
        store: true,
        stream: false,
        response_format: {
          type: "video",
          aspect_ratio: validAspectRatio,
          duration: duration || "13s",
          resolution: validResolution,
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (!videoPart || (!videoPart.data && !videoPart.uri)) {
      res.status(502).json({
        error: "Gemini Omni Flash selesai dipanggil tetapi tidak mengembalikan data video.",
      });
      return;
    }

    const mimeType = videoPart.mime_type || "video/mp4";
    const videoDataUrl = videoPart.data
      ? `data:${mimeType};base64,${videoPart.data}`
      : undefined;

    res.json({
      interactionId: interaction.id,
      mimeType,
      videoDataUrl,
      videoUri: videoPart.uri,
      aspectRatio: validAspectRatio,
      duration,
      resolution: validResolution,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/layers/generate", async (req, res) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    res.status(401).json({
      error:
        "GEMINI_API_KEY belum tersedia. Tambahkan kunci API berbayar di panel Settings > Secrets untuk membuat layer SVG dengan Nano Banana 3.",
    });
    return;
  }

  try {
    const {
      prompt,
      aspectRatio = "9:16",
      referenceImage,
    } = req.body as {
      prompt?: string;
      aspectRatio?: string;
      referenceImage?: { data: string; mimeType: string };
    };

    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: "Deskripsi grafis layer wajib diisi." });
      return;
    }

    const imageBetaAi = createImageBetaClient(apiKey);
    const parts: Array<
      | { inlineData: { data: string; mimeType: string } }
      | { text: string }
    > = [];

    if (referenceImage?.data) {
      parts.push({
        inlineData: {
          data: referenceImage.data,
          mimeType: referenceImage.mimeType || "image/png",
        },
      });
    }

    parts.push({ text: prompt.trim() });

    const response = await imageBetaAi.models.generateContent({
      model: "gemini-nano-banana-3",
      contents: { parts },
      config: {
        imageConfig: {
          task: ImageTask.SVG_LAYERING,
          aspectRatio: aspectRatio || "9:16",
        },
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });

    let svgContent = "";
    let previewDataUrl = "";
    let modelNotes = "";

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.thought) continue;
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || "image/png";
        if (mime === "image/svg+xml" || mime.includes("svg")) {
          svgContent = Buffer.from(part.inlineData.data, "base64").toString("utf-8");
        } else {
          previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        }
      } else if (part.text) {
        modelNotes += part.text;
      }
    }

    if (!svgContent && modelNotes.includes("<svg")) {
      const match = modelNotes.match(/<svg[\s\S]*<\/svg>/i);
      if (match) {
        svgContent = match[0];
      }
    }

    if (!svgContent) {
      res.status(502).json({
        error:
          "Nano Banana 3 tidak mengembalikan berkas layer SVG (image/svg+xml). Coba perjelas prompt grafis vektornya.",
      });
      return;
    }

    res.json({
      svg: svgContent,
      previewDataUrl,
      notes: modelNotes.trim() || undefined,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build belum tersedia.");
      }
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Server berjalan di http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal memulai server:", err);
  process.exit(1);
});
