import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  FULL_HOLLYWOOD_PROMPT_ID,
  SceneBeat,
  STORYBOARD_ASSET_PATH,
} from "../types/studio";

interface StoryboardScriptViewProps {
  scenes: SceneBeat[];
  onSendToOmni: (prompt: string) => void;
}

export const StoryboardScriptView: React.FC<StoryboardScriptViewProps> = ({
  scenes,
  onSendToOmni,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(FULL_HOLLYWOOD_PROMPT_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Attached Storyboard Visual Reference */}
      <div className="lg:col-span-5 bg-[#121722] border border-white/10 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-white">
            Storyboard Asli 4 Babak
          </h3>
          <span className="text-xs text-slate-400 tabular-nums">
            9:16 Vertikal
          </span>
        </div>
        <div className="rounded-lg overflow-hidden bg-[#07090F] border border-white/10">
          <img
            src={STORYBOARD_ASSET_PATH}
            alt="Storyboard pertarungan Liga Janda Mark Zuckerberg melawan Larry Page"
            referrerPolicy="no-referrer"
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* Right: Indonesian Scene Breakdown & Copyable 4K Prompt */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-[#121722] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="pb-4 border-b border-white/8">
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-tight text-white">
              Rincian Alur 13 Detik (Bahasa Indonesia)
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Mark Zuckerberg (Meta) melawan Larry Page (Google) · Gaya Sinematik 4K · Efek Pukulan Komedi &amp; Gerak Lambat.
            </p>
          </div>

          <div className="divide-y divide-white/8">
            {scenes.map((scene) => (
              <div key={scene.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    {scene.title}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-amber-400">
                    {scene.label} · {scene.sfxLabel}
                  </span>
                </div>
                <p className="text-sm text-slate-200">
                  <span className="font-semibold text-rose-400">
                    {scene.speaker}:
                  </span>{" "}
                  “{scene.dialogue}”
                </p>
                {scene.secondarySpeaker && scene.secondaryDialogue && (
                  <p className="text-sm text-slate-200">
                    <span className="font-semibold text-amber-400">
                      {scene.secondarySpeaker}:
                    </span>{" "}
                    “{scene.secondaryDialogue}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#121722] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-white">
              Prompt Lengkap Sinematik 4K
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/12 hover:border-white/30 text-xs font-medium text-slate-200 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Prompt
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onSendToOmni(FULL_HOLLYWOOD_PROMPT_ID)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
              >
                Kirim ke Animasi Foto
              </button>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300 bg-[#0B0E14] border border-white/8 rounded-lg p-4">
            {FULL_HOLLYWOOD_PROMPT_ID}
          </pre>
        </div>
      </div>
    </div>
  );
};
