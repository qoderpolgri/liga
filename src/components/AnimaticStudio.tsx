import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  FULL_HOLLYWOOD_PROMPT_ID,
  SceneBeat,
  STORYBOARD_ASSET_PATH,
  TOTAL_DURATION_SEC,
} from "../types/studio";
import { ArenaAudioSynth } from "../utils/audioSynth";

interface AnimaticStudioProps {
  scenes: SceneBeat[];
  onUpdateScene: (id: string, patch: Partial<SceneBeat>) => void;
  onOpenOmniWithPrompt: (prompt: string) => void;
}

const CANVAS_W = 720;
const CANVAS_H = 1280;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const AnimaticStudio: React.FC<AnimaticStudioProps> = ({
  scenes,
  onUpdateScene,
  onOpenOmniWithPrompt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<ArenaAudioSynth | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number | null>(null);
  const currentTimeRef = useRef<number>(0);

  const [imageReady, setImageReady] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedSceneId, setSelectedSceneId] = useState<string>(scenes[0].id);
  const [framingMode, setFramingMode] = useState<"focus" | "full">("focus");
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  if (!audioRef.current) {
    audioRef.current = new ArenaAudioSynth();
  }

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageRef.current = img;
      setImageReady(true);
      setImageError(false);
    };
    img.onerror = () => {
      setImageError(true);
    };
    img.src = STORYBOARD_ASSET_PATH;
  }, []);

  const getActiveScene = useCallback(
    (t: number): SceneBeat => {
      const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC - 0.001, t));
      return (
        scenes.find((s) => clamped >= s.startSec && clamped < s.endSec) ??
        scenes[scenes.length - 1]
      );
    },
    [scenes]
  );

  const drawFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const scene = getActiveScene(t);
      const sceneDur = scene.endSec - scene.startSec;
      const localProgress = Math.max(
        0,
        Math.min(1, (t - scene.startSec) / sceneDur)
      );

      // Clear background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bgGrad.addColorStop(0, "#090D16");
      bgGrad.addColorStop(0.5, "#151B2E");
      bgGrad.addColorStop(1, "#07090F");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      const img = imageRef.current;

      // Camera shake calculation for impact & knockout beats
      let shakeX = 0;
      let shakeY = 0;
      if (
        (t >= 6.7 && t <= 7.2) ||
        (t >= 8.3 && t <= 8.8) ||
        (t >= 10.05 && t <= 10.65)
      ) {
        const intensity = t >= 10 ? 14 : 11;
        shakeX = Math.sin(t * 95) * intensity;
        shakeY = Math.cos(t * 110) * intensity;
      }

      if (img && img.naturalWidth > 0) {
        const sx = 0;
        const sw = img.naturalWidth;
        const sy = scene.crop.y * img.naturalHeight;
        const sh = scene.crop.h * img.naturalHeight;

        // 1. Atmospheric blurred vertical fill
        ctx.save();
        ctx.filter = "blur(24px) brightness(0.45)";
        const bgScale = Math.max(CANVAS_W / sw, CANVAS_H / sh) * 1.15;
        const bgW = sw * bgScale;
        const bgH = sh * bgScale;
        ctx.drawImage(
          img,
          sx,
          sy,
          sw,
          sh,
          (CANVAS_W - bgW) / 2,
          (CANVAS_H - bgH) / 2,
          bgW,
          bgH
        );
        ctx.restore();

        // Dark gradient scrim over ambient backdrop
        const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        scrim.addColorStop(0, "rgba(9,13,22,0.82)");
        scrim.addColorStop(0.22, "rgba(9,13,22,0.25)");
        scrim.addColorStop(0.76, "rgba(9,13,22,0.35)");
        scrim.addColorStop(1, "rgba(9,13,22,0.92)");
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // 2. Dynamic main panel render
        ctx.save();
        ctx.translate(shakeX, shakeY);

        if (framingMode === "focus") {
          // Vertical cinematic stage filling center 68% height with Ken Burns pan
          const stageY = 170;
          const stageH = 740;
          const baseScale = stageH / sh;
          let zoom = 1.05;
          let panXRatio = 0.5;

          if (scene.cameraStyle === "sweep") {
            zoom = 1.12 + localProgress * 0.08;
            panXRatio = 0.25 + localProgress * 0.5;
          } else if (scene.cameraStyle === "duel") {
            zoom = 1.18 + Math.sin(localProgress * Math.PI) * 0.08;
            panXRatio = localProgress < 0.48 ? 0.28 : 0.72;
          } else if (scene.cameraStyle === "impact") {
            zoom = 1.15 + Math.sin(localProgress * Math.PI) * 0.16;
            panXRatio = localProgress < 0.5 ? 0.4 : 0.62;
          } else {
            zoom = 1.24 - localProgress * 0.12;
            panXRatio = 0.5;
          }

          const drawW = sw * baseScale * zoom;
          const drawH = sh * baseScale * zoom;
          const overflowX = Math.max(0, drawW - CANVAS_W);
          const dx = -overflowX * panXRatio;
          const dy = stageY - (drawH - stageH) / 2;

          ctx.beginPath();
          ctx.rect(0, stageY, CANVAS_W, stageH);
          ctx.clip();
          ctx.drawImage(img, sx, sy, sw, sh, dx, dy, drawW, drawH);

          // Speed lines during action beat
          if (scene.cameraStyle === "impact") {
            ctx.strokeStyle = "rgba(255,255,255,0.22)";
            ctx.lineWidth = 3;
            for (let i = 0; i < 14; i++) {
              const angle = (i / 14) * Math.PI * 2 + t * 2.2;
              const cx = CANVAS_W / 2;
              const cy = stageY + stageH / 2;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(angle) * 230, cy + Math.sin(angle) * 230);
              ctx.lineTo(cx + Math.cos(angle) * 480, cy + Math.sin(angle) * 480);
              ctx.stroke();
            }
          }
        } else {
          // Full uncropped panel fit cleanly inside 9:16 broadcast stage
          const pad = 24;
          const targetW = CANVAS_W - pad * 2;
          const zoom = 1 + Math.sin(localProgress * Math.PI) * 0.035;
          const targetH = (sh / sw) * targetW;
          const stageY = (CANVAS_H - targetH) / 2 - 40;

          ctx.save();
          drawRoundedRect(ctx, pad, stageY, targetW, targetH, 16);
          ctx.clip();
          const zw = targetW * zoom;
          const zh = targetH * zoom;
          ctx.drawImage(
            img,
            sx,
            sy,
            sw,
            sh,
            pad - (zw - targetW) / 2,
            stageY - (zh - targetH) / 2,
            zw,
            zh
          );
          ctx.restore();

          ctx.strokeStyle = "rgba(255,255,255,0.18)";
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, pad, stageY, targetW, targetH, 16);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Impact flash overlay
      if (
        (t >= 6.72 && t <= 6.86) ||
        (t >= 8.32 && t <= 8.46) ||
        (t >= 10.06 && t <= 10.22)
      ) {
        ctx.fillStyle = "rgba(255,255,255,0.38)";
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Top broadcast bar
      ctx.fillStyle = "rgba(11,14,20,0.9)";
      ctx.fillRect(0, 0, CANVAS_W, 132);

      // Crimson Liga Janda banner
      ctx.fillStyle = "#E11D48";
      drawRoundedRect(ctx, 28, 34, 210, 54, 8);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '700 32px "Barlow Condensed", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("LIGA JANDA", 133, 72);

      // Match title
      ctx.textAlign = "left";
      ctx.fillStyle = "#F8FAFC";
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("META VS GOOGLE", 258, 56);
      ctx.fillStyle = "#94A3B8";
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(
        `${scene.label.toUpperCase()}  •  ${t.toFixed(1)}s / ${TOTAL_DURATION_SEC}.0s`,
        258,
        84
      );

      // Slow-mo indicator badge inside video
      if (scene.slowMo) {
        ctx.fillStyle = "rgba(245,158,11,0.18)";
        drawRoundedRect(ctx, 514, 102, 178, 32, 6);
        ctx.fill();
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#FBBF24";
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("GERAK LAMBAT", 603, 124);
      }

      // Active dialogue / commentator box at bottom
      const isSecondLineActive =
        Boolean(scene.secondaryDialogue) && localProgress >= 0.48;
      const activeSpeaker = isSecondLineActive
        ? scene.secondarySpeaker || scene.speaker
        : scene.speaker;
      const activeText = isSecondLineActive
        ? scene.secondaryDialogue || scene.dialogue
        : scene.dialogue;

      const boxX = 32;
      const boxY = 935;
      const boxW = CANVAS_W - 64;
      const boxH = 264;

      ctx.fillStyle = "rgba(11,14,20,0.94)";
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 16);
      ctx.fill();
      ctx.strokeStyle =
        scene.cameraStyle === "impact" || scene.cameraStyle === "knockout"
          ? "#E11D48"
          : "#38BDF8";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Speaker tag
      ctx.fillStyle =
        activeSpeaker.includes("Larry")
          ? "#F59E0B"
          : activeSpeaker.includes("Mark")
            ? "#38BDF8"
            : "#E11D48";
      drawRoundedRect(ctx, boxX + 24, boxY + 22, 250, 38, 6);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(activeSpeaker.toUpperCase(), boxX + 149, boxY + 48);

      // Dialogue lines
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "left";
      const lines = wrapCanvasText(ctx, `"${activeText}"`, boxW - 56);
      lines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(line, boxX + 28, boxY + 106 + idx * 44);
      });

      // Bottom progress bar
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(0, CANVAS_H - 14, CANVAS_W, 14);
      ctx.fillStyle = "#E11D48";
      ctx.fillRect(0, CANVAS_H - 14, (t / TOTAL_DURATION_SEC) * CANVAS_W, 14);
    },
    [framingMode, getActiveScene]
  );

  useEffect(() => {
    if (imageReady || imageError) {
      drawFrame(currentTime);
    }
  }, [currentTime, drawFrame, imageReady, imageError]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameTsRef.current = null;
      return;
    }

    const tick = (ts: number) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = ts;
      }
      const dt = (ts - lastFrameTsRef.current) / 1000;
      lastFrameTsRef.current = ts;

      const nextTime = currentTimeRef.current + dt;
      if (nextTime >= TOTAL_DURATION_SEC) {
        currentTimeRef.current = TOTAL_DURATION_SEC;
        setCurrentTime(TOTAL_DURATION_SEC);
        drawFrame(TOTAL_DURATION_SEC);
        setIsPlaying(false);
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      setSelectedSceneId(getActiveScene(nextTime).id);
      drawFrame(nextTime);
      audioRef.current?.triggerAtTime(nextTime, !isMuted);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [drawFrame, getActiveScene, isMuted, isPlaying]);

  const handleTogglePlay = () => {
    audioRef.current?.ensureContext();
    if (currentTimeRef.current >= TOTAL_DURATION_SEC - 0.05) {
      currentTimeRef.current = 0;
      setCurrentTime(0);
      audioRef.current?.resetCues();
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    audioRef.current?.ensureContext();
    audioRef.current?.resetCues();
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setSelectedSceneId(scenes[0].id);
    drawFrame(0);
    setIsPlaying(true);
  };

  const handleSeek = (sec: number) => {
    audioRef.current?.resetCues();
    currentTimeRef.current = sec;
    setCurrentTime(sec);
    setSelectedSceneId(getActiveScene(sec).id);
    drawFrame(sec);
  };

  const handleRecordAndDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;

    setRenderError(null);
    setRecordedVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    try {
      const synth = audioRef.current!;
      synth.ensureContext();
      synth.resetCues();

      const videoStream = canvas.captureStream(30);
      const audioStream = synth.getRecordingStream();
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks(),
      ]);

      const preferredTypes = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) ||
        "video/webm";

      const recorder = new MediaRecorder(combined, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
        setIsRecording(false);

        const a = document.createElement("a");
        a.href = url;
        a.download = "liga-janda-meta-vs-google-9x16.webm";
        a.click();
      };

      setIsRecording(true);
      currentTimeRef.current = 0;
      setCurrentTime(0);
      drawFrame(0);

      recorder.start(200);
      setIsPlaying(true);

      const checkEnd = window.setInterval(() => {
        if (currentTimeRef.current >= TOTAL_DURATION_SEC - 0.02) {
          window.clearInterval(checkEnd);
          setTimeout(() => {
            if (recorder.state !== "inactive") {
              recorder.stop();
            }
          }, 180);
        }
      }, 100);
    } catch (err) {
      setIsRecording(false);
      setRenderError(
        err instanceof Error
          ? `Gagal merekam video browser: ${err.message}`
          : "Peramban tidak mendukung perekaman video."
      );
    }
  };

  const selectedScene =
    scenes.find((s) => s.id === selectedSceneId) ?? scenes[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: 9:16 Vertical Stage Viewport */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div className="w-full max-w-[380px] bg-[#121722] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs text-slate-400 tabular-nums">
              <span>Rasio 9:16</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>13 Detik</span>
            </div>
            <div className="flex items-center gap-1 bg-[#0B0E14] p-1 rounded-lg border border-white/8">
              <button
                type="button"
                onClick={() => setFramingMode("focus")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  framingMode === "focus"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Fokus Dinamis
              </button>
              <button
                type="button"
                onClick={() => setFramingMode("full")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  framingMode === "full"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Panel Penuh
              </button>
            </div>
          </div>

          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-lg bg-[#07090F] border border-white/10">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-full object-contain block"
            />
            {isRecording && (
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold tabular-nums">
                Merekam {currentTime.toFixed(1)}d
              </div>
            )}
          </div>

          {/* Transport Controls */}
          <div className="mt-4 space-y-3">
            <input
              type="range"
              min={0}
              max={TOTAL_DURATION_SEC}
              step={0.05}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Garis waktu video 13 detik"
              className="w-full accent-rose-600 cursor-pointer"
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? "Jeda" : "Putar 13d"}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  title="Putar ulang dari detik 0"
                  className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10 hover:border-white/25 text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  title={isMuted ? "Aktifkan suara efek" : "Bisukan suara efek"}
                  className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10 hover:border-white/25 text-slate-200 transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-amber-400" />
                  )}
                </button>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-300">
                {currentTime.toFixed(1)}d / 13.0d
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: 4-Beat Timeline & Dialogue Director */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-[#121722] border border-white/10 rounded-xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/8">
            <div>
              <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white">
                Sutradara Pertarungan Liga Janda
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Mark Zuckerberg melawan Larry Page dalam 4 babak berdurasi tepat 13 detik.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecordAndDownload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {isRecording ? "Sedang Merekam..." : "Rekam & Unduh .webm"}
              </button>
              <button
                type="button"
                onClick={() => onOpenOmniWithPrompt(FULL_HOLLYWOOD_PROMPT_ID)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-amber-400/60 text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                Render AI 4K
              </button>
            </div>
          </div>

          {renderError && (
            <div className="mt-4 p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-sm text-rose-200">
              {renderError}
            </div>
          )}

          {recordedVideoUrl && (
            <div className="mt-4 p-4 rounded-lg bg-emerald-950/30 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-emerald-200">
                <Film className="w-4 h-4 shrink-0" />
                <span>Video 9:16 berdurasi 13 detik siap diputar dan diunduh.</span>
              </div>
              <a
                href={recordedVideoUrl}
                download="liga-janda-meta-vs-google-9x16.webm"
                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Unduh Ulang .webm
              </a>
            </div>
          )}

          {/* 4-Scene Timeline Selector */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {scenes.map((scene) => {
              const isSelected = scene.id === selectedScene.id;
              const isActivePlayback =
                currentTime >= scene.startSec && currentTime < scene.endSec;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleSeek(scene.startSec + 0.05)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    isSelected || isActivePlayback
                      ? "bg-[#1A2233] border-rose-500 text-white"
                      : "bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-mono tabular-nums text-amber-400">
                    {scene.label}
                  </div>
                  <div className="mt-1 text-sm font-semibold leading-snug line-clamp-2">
                    {scene.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Scene Live Dialogue Editor */}
          <div className="mt-6 pt-6 border-t border-white/8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Ubah Dialog & Efek: {selectedScene.label}
              </h3>
              <span className="text-xs text-slate-400">
                {selectedScene.sfxLabel}
                {selectedScene.slowMo ? " · Gerak Lambat" : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {selectedScene.speaker}
                </label>
                <input
                  type="text"
                  value={selectedScene.dialogue}
                  onChange={(e) =>
                    onUpdateScene(selectedScene.id, { dialogue: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              {selectedScene.secondarySpeaker && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    {selectedScene.secondarySpeaker}
                  </label>
                  <input
                    type="text"
                    value={selectedScene.secondaryDialogue || ""}
                    onChange={(e) =>
                      onUpdateScene(selectedScene.id, {
                        secondaryDialogue: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedScene.slowMo}
                    onChange={(e) =>
                      onUpdateScene(selectedScene.id, { slowMo: e.target.checked })
                    }
                    className="w-4 h-4 accent-rose-600 rounded"
                  />
                  Aktifkan label Gerak Lambat pada adegan ini
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
