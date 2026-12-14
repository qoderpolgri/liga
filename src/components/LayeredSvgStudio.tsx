import React, { useCallback, useEffect, useMemo, useState } from "react";
import DOMPurify from "dompurify";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { DEFAULT_LAYERED_SVG } from "../data/defaultLayeredSvg";

interface SvgLayerItem {
  index: number;
  id: string;
  label: string;
  visible: boolean;
  primaryFill: string;
  primaryStroke: string;
}

interface SvgTextItem {
  index: number;
  content: string;
  layerLabel: string;
}

function sanitizeSvgString(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    ADD_ATTR: ["data-layer-name"],
  });
}

function parseSvgStructure(svgString: string): {
  sanitized: string;
  layers: SvgLayerItem[];
  texts: SvgTextItem[];
} {
  const sanitized = sanitizeSvgString(svgString);
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, "image/svg+xml");
  const svgEl = doc.querySelector("svg");

  if (!svgEl) {
    return { sanitized, layers: [], texts: [] };
  }

  const groupNodes = Array.from(svgEl.children).filter(
    (el) => el.tagName.toLowerCase() === "g"
  );

  const layers: SvgLayerItem[] = groupNodes.map((g, idx) => {
    const id = g.getAttribute("id") || `layer-${idx + 1}`;
    const label = g.getAttribute("data-layer-name") || id;
    const styleDisplay = (g as HTMLElement).style?.display;
    const attrDisplay = g.getAttribute("display");
    const visible = styleDisplay !== "none" && attrDisplay !== "none";

    const coloredShape = g.querySelector(
      "rect, circle, ellipse, polygon, path, line, text"
    );
    const fillAttr = coloredShape?.getAttribute("fill") || "";
    const strokeAttr = coloredShape?.getAttribute("stroke") || "";

    return {
      index: idx,
      id,
      label,
      visible,
      primaryFill: fillAttr.startsWith("#") ? fillAttr : "#FFFFFF",
      primaryStroke: strokeAttr.startsWith("#") ? strokeAttr : "#E11D48",
    };
  });

  const textNodes = Array.from(svgEl.querySelectorAll("text"));
  const texts: SvgTextItem[] = textNodes.map((t, idx) => {
    const parentGroup = t.closest("g");
    const layerLabel =
      parentGroup?.getAttribute("data-layer-name") ||
      parentGroup?.getAttribute("id") ||
      "Teks Umum";
    return {
      index: idx,
      content: t.textContent || "",
      layerLabel,
    };
  });

  return {
    sanitized: new XMLSerializer().serializeToString(svgEl),
    layers,
    texts,
  };
}

export const LayeredSvgStudio: React.FC = () => {
  const [svgMarkup, setSvgMarkup] = useState<string>(() =>
    sanitizeSvgString(DEFAULT_LAYERED_SVG)
  );
  const [prompt, setPrompt] = useState(
    "Poster pertarungan gulat kocak Liga Janda antara Mark Zuckerberg (Meta biru) dan Larry Page (Google warna-warni) di arena penuh sorotan lampu, gaya grafis vektor berlapis yang rapi dengan teks bahasa Indonesia."
  );
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "1:1" | "16:9">("9:16");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedLayerIdx, setSelectedLayerIdx] = useState<number>(0);

  const parsed = useMemo(() => parseSvgStructure(svgMarkup), [svgMarkup]);

  useEffect(() => {
    if (selectedLayerIdx >= parsed.layers.length && parsed.layers.length > 0) {
      setSelectedLayerIdx(0);
    }
  }, [parsed.layers.length, selectedLayerIdx]);

  const mutateSvg = useCallback(
    (mutator: (svgEl: SVGSVGElement) => void) => {
      const sanitized = sanitizeSvgString(svgMarkup);
      const parser = new DOMParser();
      const doc = parser.parseFromString(sanitized, "image/svg+xml");
      const svgEl = doc.querySelector("svg") as SVGSVGElement | null;
      if (!svgEl) return;

      mutator(svgEl);
      const nextRaw = new XMLSerializer().serializeToString(svgEl);
      setSvgMarkup(sanitizeSvgString(nextRaw));
    },
    [svgMarkup]
  );

  const handleToggleLayer = (layerIdx: number) => {
    mutateSvg((svgEl) => {
      const groups = Array.from(svgEl.children).filter(
        (el) => el.tagName.toLowerCase() === "g"
      );
      const target = groups[layerIdx];
      if (!target) return;
      const isHidden = target.getAttribute("display") === "none";
      if (isHidden) {
        target.removeAttribute("display");
      } else {
        target.setAttribute("display", "none");
      }
    });
  };

  const handleMoveLayer = (layerIdx: number, direction: -1 | 1) => {
    mutateSvg((svgEl) => {
      const groups = Array.from(svgEl.children).filter(
        (el) => el.tagName.toLowerCase() === "g"
      );
      const targetIdx = layerIdx + direction;
      if (targetIdx < 0 || targetIdx >= groups.length) return;

      const currentNode = groups[layerIdx];
      const swapNode = groups[targetIdx];
      if (direction === -1) {
        svgEl.insertBefore(currentNode, swapNode);
      } else {
        svgEl.insertBefore(swapNode, currentNode);
      }
      setSelectedLayerIdx(targetIdx);
    });
  };

  const handleUpdateText = (textIdx: number, newValue: string) => {
    mutateSvg((svgEl) => {
      const textNodes = Array.from(svgEl.querySelectorAll("text"));
      const node = textNodes[textIdx];
      if (node) {
        node.textContent = newValue;
      }
    });
  };

  const handleUpdateLayerColor = (
    layerIdx: number,
    prop: "fill" | "stroke",
    colorHex: string
  ) => {
    mutateSvg((svgEl) => {
      const groups = Array.from(svgEl.children).filter(
        (el) => el.tagName.toLowerCase() === "g"
      );
      const target = groups[layerIdx];
      if (!target) return;

      const elements = target.querySelectorAll(
        "rect, circle, ellipse, polygon, path, line, text"
      );
      elements.forEach((el) => {
        const current = el.getAttribute(prop);
        if (current && current !== "none" && !current.startsWith("url(")) {
          el.setAttribute(prop, colorHex);
        }
      });
    });
  };

  const handleGenerateLayeredSvg = async () => {
    if (!prompt.trim()) {
      setErrorMsg("Masukkan deskripsi grafis SVG terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/layers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
        }),
      });
      const data = (await res.json()) as { svg?: string; error?: string };
      if (!res.ok || !data.svg) {
        setErrorMsg(
          data.error || "Gagal menghasilkan layer SVG dari Nano Banana 3."
        );
        return;
      }
      setSvgMarkup(sanitizeSvgString(data.svg));
      setSelectedLayerIdx(0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Kesalahan jaringan: ${err.message}`
          : "Gagal menghubungi server Nano Banana 3."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportSvg = () => {
    const clean = sanitizeSvgString(parsed.sanitized);
    const blob = new Blob([clean], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "liga-janda-layer-editor.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedLayer = parsed.layers[selectedLayerIdx];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Live SVG Canvas Viewport */}
      <div className="lg:col-span-5 bg-[#121722] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs text-slate-400 tabular-nums">
            <span>{parsed.layers.length} Layer Grup</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{parsed.texts.length} Teks Suntingan</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSvgMarkup(sanitizeSvgString(DEFAULT_LAYERED_SVG))}
              title="Kembalikan template Liga Janda"
              className="p-2 rounded-lg bg-[#0B0E14] border border-white/10 hover:border-white/25 text-slate-300 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor .svg
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-[#07090F] border border-white/10 p-3 flex items-center justify-center min-h-[420px]">
          <div
            className="w-full max-w-[360px] [&>svg]:w-full [&>svg]:h-auto [&>svg]:rounded"
            dangerouslySetInnerHTML={{ __html: parsed.sanitized }}
          />
        </div>
      </div>

      {/* Right: AI Generator + Layer Stack + Text & Color Controls */}
      <div className="lg:col-span-7 space-y-6">
        {/* Nano Banana 3 Layered SVG Generator */}
        <div className="bg-[#121722] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/8">
            <div>
              <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white">
                Editor Layer SVG (Nano Banana 3)
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Hasilkan grafis vektor berlapis, atur urutan layer, sunting teks secara langsung, dan ekspor berkas .svg.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Deskripsikan poster atau grafis berlapis..."
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-rose-500"
            />
            <select
              value={aspectRatio}
              onChange={(e) =>
                setAspectRatio(e.target.value as "9:16" | "1:1" | "16:9")
              }
              aria-label="Rasio SVG"
              className="px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white"
            >
              <option value="9:16">9:16 Vertikal</option>
              <option value="1:1">1:1 Persegi</option>
              <option value="16:9">16:9 Lanskap</option>
            </select>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerateLayeredSvg()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Membuat Layer...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Buat Layer AI
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-rose-950/45 border border-rose-500/40 flex items-start gap-2.5 text-sm text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Layer Stack & Color Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Layers */}
          <div className="bg-[#121722] border border-white/10 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white pb-3 border-b border-white/8">
              <Layers className="w-4 h-4 text-rose-400" />
              <span>Susunan Layer (&lt;g&gt;)</span>
            </div>

            {parsed.layers.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Tidak ada grup &lt;g&gt; terdeteksi pada SVG ini.
              </p>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {parsed.layers.map((layer) => (
                  <div
                    key={`${layer.id}-${layer.index}`}
                    onClick={() => setSelectedLayerIdx(layer.index)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                      selectedLayerIdx === layer.index
                        ? "bg-[#1A2233] border-rose-500 text-white"
                        : "bg-[#0B0E14] border-white/8 text-slate-300 hover:border-white/20"
                    }`}
                  >
                    <span className="text-xs font-medium truncate">
                      {layer.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveLayer(layer.index, -1);
                        }}
                        disabled={layer.index === 0}
                        title="Turunkan urutan layer"
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveLayer(layer.index, 1);
                        }}
                        disabled={layer.index === parsed.layers.length - 1}
                        title="Naikkan urutan layer"
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleLayer(layer.index);
                        }}
                        title={
                          layer.visible ? "Sembunyikan layer" : "Tampilkan layer"
                        }
                        className="p-1 rounded hover:bg-white/10"
                      >
                        {layer.visible ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedLayer && (
              <div className="pt-3 border-t border-white/8 space-y-3">
                <p className="text-xs font-medium text-slate-400">
                  Ubah Warna Layer: {selectedLayer.label}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300">
                    <span>Isi (Fill)</span>
                    <input
                      type="color"
                      value={selectedLayer.primaryFill}
                      onChange={(e) =>
                        handleUpdateLayerColor(
                          selectedLayer.index,
                          "fill",
                          e.target.value
                        )
                      }
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300">
                    <span>Garis (Stroke)</span>
                    <input
                      type="color"
                      value={selectedLayer.primaryStroke}
                      onChange={(e) =>
                        handleUpdateLayerColor(
                          selectedLayer.index,
                          "stroke",
                          e.target.value
                        )
                      }
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Live Text Copy Editor */}
          <div className="bg-[#121722] border border-white/10 rounded-xl p-5 space-y-3">
            <div className="text-sm font-semibold text-white pb-3 border-b border-white/8">
              Sunting Teks SVG (&lt;text&gt;)
            </div>

            {parsed.texts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Belum ada elemen &lt;text&gt; di dalam SVG ini.
              </p>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {parsed.texts.map((item) => (
                  <div key={item.index}>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      {item.layerLabel}
                    </label>
                    <input
                      type="text"
                      value={item.content}
                      onChange={(e) =>
                        handleUpdateText(item.index, e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
