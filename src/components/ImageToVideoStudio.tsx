import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  FULL_HOLLYWOOD_PROMPT_ID,
  INITIAL_SCENE_BEATS,
  STORYBOARD_ASSET_PATH,
} from "../types/studio";

interface ImageToVideoStudioProps {
  externalPrompt?: string | null;
}

interface UploadedPhoto {
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

export const ImageToVideoStudio: React.FC<ImageToVideoStudioProps> = ({
  externalPrompt,
}) => {
  const [photo, setPhoto] = useState<UploadedPhoto | null>(null);
  const [prompt, setPrompt] = useState(FULL_HOLLYWOOD_PROMPT_ID);
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9">("9:16");
  const [duration, setDuration] = useState<string>("13s");
  const [resolution, setResolution] = useState<"720p" | "1080p" | "4k">("720p");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [followUpPrompt, setFollowUpPrompt] = useState("");

  useEffect(() => {
    if (externalPrompt) {
      setPrompt(externalPrompt);
    }
  }, [externalPrompt]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Harap unggah berkas gambar (PNG, JPG, atau WEBP).");
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] || "";
      setPhoto({
        name: file.name,
        mimeType: file.type,
        base64,
        previewUrl: result,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleLoadStoryboard = async (cropSceneIndex?: number) => {
    setErrorMsg(null);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Gagal memuat gambar storyboard."));
        img.src = STORYBOARD_ASSET_PATH;
      });

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (typeof cropSceneIndex === "number") {
        const beat = INITIAL_SCENE_BEATS[cropSceneIndex];
        const sy = Math.floor(beat.crop.y * img.naturalHeight);
        const sh = Math.floor(beat.crop.h * img.naturalHeight);
        canvas.width = img.naturalWidth;
        canvas.height = sh;
        ctx.drawImage(img, 0, sy, img.naturalWidth, sh, 0, 0, img.naturalWidth, sh);
      } else {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
      }

      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.split(",")[1] || "";
      setPhoto({
        name:
          typeof cropSceneIndex === "number"
            ? `liga-janda-adegan-${cropSceneIndex + 1}.png`
            : "liga-janda-storyboard.png",
        mimeType: "image/png",
        base64,
        previewUrl: dataUrl,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat aset storyboard."
      );
    }
  };

  const runVideoGeneration = async (useFollowUp: boolean) => {
    const activePrompt = useFollowUp ? followUpPrompt.trim() : prompt.trim();
    if (!activePrompt) {
      setErrorMsg("Tuliskan arahan video terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activePrompt,
          images:
            !useFollowUp && photo
              ? [{ data: photo.base64, mimeType: photo.mimeType }]
              : undefined,
          aspectRatio,
          duration,
          resolution,
          previousInteractionId: useFollowUp ? interactionId : undefined,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        videoDataUrl?: string;
        videoUri?: string;
        interactionId?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menghasilkan video dari server.");
        return;
      }

      setVideoUrl(data.videoDataUrl || data.videoUri || null);
      if (data.interactionId) {
        setInteractionId(data.interactionId);
      }
      if (useFollowUp) {
        setFollowUpPrompt("");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Kesalahan jaringan: ${err.message}`
          : "Gagal menghubungi server generasi video."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Photo Input & Parameters */}
      <div className="lg:col-span-6 bg-[#121722] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="pb-4 border-b border-white/8">
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white">
            Animasikan Foto Menjadi Video
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Unggah foto atau muat adegan Liga Janda lalu ubah menjadi video rasio 9:16 atau 16:9 dengan Gemini Omni Flash.
          </p>
        </div>

        {/* Upload Zone */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">
              Gambar Referensi (Opsional)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleLoadStoryboard()}
                className="px-2.5 py-1 rounded bg-[#0B0E14] border border-white/12 hover:border-rose-500 text-xs text-slate-200 transition-colors"
              >
                Storyboard Penuh
              </button>
              {INITIAL_SCENE_BEATS.map((beat, idx) => (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => void handleLoadStoryboard(idx)}
                  className="px-2.5 py-1 rounded bg-[#0B0E14] border border-white/12 hover:border-amber-400 text-xs text-slate-300 transition-colors"
                >
                  Adegan {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {photo ? (
            <div className="relative rounded-lg overflow-hidden border border-white/12 bg-[#0B0E14] p-3 flex items-center gap-4">
              <img
                src={photo.previewUrl}
                alt={photo.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 object-cover rounded-md shrink-0 bg-slate-900"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">
                  {photo.name}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{photo.mimeType}</p>
              </div>
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Hapus foto"
                className="p-2 rounded-lg bg-rose-950/50 hover:bg-rose-900 text-rose-200 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-lg border border-dashed border-white/20 bg-[#0B0E14] hover:border-rose-500 cursor-pointer transition-colors text-center">
              <ImagePlus className="w-7 h-7 text-slate-400" />
              <span className="text-sm font-medium text-slate-200">
                Klik untuk mengunggah foto (PNG, JPG, WEBP)
              </span>
              <span className="text-xs text-slate-400">
                Atau pilih tombol Storyboard / Adegan 1–4 di atas
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>

        {/* Aspect Ratio, Duration & Resolution */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Rasio Video
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
              <button
                type="button"
                onClick={() => setAspectRatio("9:16")}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  aspectRatio === "9:16"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                9:16 Vertikal
              </button>
              <button
                type="button"
                onClick={() => setAspectRatio("16:9")}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  aspectRatio === "16:9"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                16:9 Lanskap
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="video-duration"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Durasi
            </label>
            <select
              id="video-duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-rose-500"
            >
              {[3, 5, 6, 8, 10, 12, 13, 15].map((sec) => (
                <option key={sec} value={`${sec}s`}>
                  {sec} Detik
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="video-res"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Kualitas
            </label>
            <select
              id="video-res"
              value={resolution}
              onChange={(e) =>
                setResolution(e.target.value as "720p" | "1080p" | "4k")
              }
              className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-rose-500"
            >
              <option value="720p">720p HD</option>
              <option value="1080p">1080p Full HD</option>
              <option value="4k">4K Sinematik</option>
            </select>
          </div>
        </div>

        {/* Prompt */}
        <div>
          <label
            htmlFor="omni-prompt"
            className="block text-xs font-medium text-slate-400 mb-1.5"
          >
            Skenario & Arahan Gerakan (Bahasa Indonesia)
          </label>
          <textarea
            id="omni-prompt"
            rows={7}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white leading-relaxed focus:outline-none focus:border-rose-500"
          />
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void runVideoGeneration(false)}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Merender Video dengan Gemini Omni Flash...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Buat Video Sinematik ({aspectRatio} · {duration})
            </>
          )}
        </button>
      </div>

      {/* Right: Output Video Player & Multi-turn Edit */}
      <div className="lg:col-span-6 bg-[#121722] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-white/8">
          <h3 className="text-lg font-semibold text-white">Pratinjau Hasil Video</h3>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {aspectRatio} · {duration} · {resolution.toUpperCase()}
          </span>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-lg bg-rose-950/45 border border-rose-500/40 flex items-start gap-3 text-sm text-rose-200">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-100">Gagal Merender Video</p>
              <p className="mt-1 leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        )}

        {videoUrl ? (
          <div className="space-y-4">
            <div
              className={`mx-auto overflow-hidden rounded-lg bg-[#07090F] border border-white/10 ${
                aspectRatio === "9:16" ? "max-w-[340px] aspect-[9/16]" : "w-full aspect-video"
              }`}
            >
              <video
                src={videoUrl}
                controls
                playsInline
                autoPlay
                loop
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <a
                href={videoUrl}
                download={`liga-janda-omni-${aspectRatio.replace(":", "x")}.mp4`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                Unduh Video .mp4
              </a>
            </div>

            {interactionId && (
              <div className="pt-4 border-t border-white/8 space-y-3">
                <label className="block text-xs font-medium text-slate-300">
                  Sunting atau Lanjutkan Video Ini (Multi-Turn)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Contoh: Tambahkan efek asap dan sorotan lampu lebih dramatis..."
                    value={followUpPrompt}
                    onChange={(e) => setFollowUpPrompt(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    disabled={isLoading || !followUpPrompt.trim()}
                    onClick={() => void runVideoGeneration(true)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    Perbarui
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-20 px-6 rounded-lg bg-[#0B0E14] border border-white/8 flex flex-col items-center justify-center text-center">
            <Film className="w-10 h-10 text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-300">
              Belum ada video yang dirender di sesi ini.
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-sm">
              Unggah foto atau muat salah satu adegan Liga Janda, lalu tekan tombol Buat Video Sinematik untuk menghasilkan video via Gemini Omni Flash.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
