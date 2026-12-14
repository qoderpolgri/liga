import { useState } from "react";
import { AnimaticStudio } from "./components/AnimaticStudio";
import { ImageToVideoStudio } from "./components/ImageToVideoStudio";
import { LayeredSvgStudio } from "./components/LayeredSvgStudio";
import { StoryboardScriptView } from "./components/StoryboardScriptView";
import {
  FULL_HOLLYWOOD_PROMPT_ID,
  INITIAL_SCENE_BEATS,
  SceneBeat,
} from "./types/studio";

type StudioTab = "animatic" | "omni" | "layers" | "script";

export function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("animatic");
  const [scenes, setScenes] = useState<SceneBeat[]>(INITIAL_SCENE_BEATS);
  const [omniExternalPrompt, setOmniExternalPrompt] = useState<string | null>(
    null
  );

  const handleUpdateScene = (id: string, patch: Partial<SceneBeat>) => {
    setScenes((prev) =>
      prev.map((scene) => (scene.id === id ? { ...scene, ...patch } : scene))
    );
  };

  const handleOpenOmniWithPrompt = (promptText: string) => {
    setOmniExternalPrompt(promptText);
    setActiveTab("omni");
  };

  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: "animatic", label: "Studio 13 Detik" },
    { id: "omni", label: "Animasi Foto" },
    { id: "layers", label: "Editor Layer SVG" },
    { id: "script", label: "Naskah Adegan" },
  ];

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 1 row, 3 zones separated by gap-8 */}
      <header className="border-b border-white/10 bg-[#0B0E14]/95">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("animatic")}
            className="font-[var(--font-display)] text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 text-left"
          >
            Studio Liga Janda
          </button>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "border-rose-500 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleOpenOmniWithPrompt(FULL_HOLLYWOOD_PROMPT_ID)}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Buat Video AI
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/8">
          <div className="max-w-2xl">
            <h1 className="font-[var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
              Meta Melawan Google di Arena Liga Janda
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Mark Zuckerberg vs Larry Page · Rasio 9:16 Vertikal · Durasi 13 Detik · Bahasa Indonesia
            </p>
          </div>
        </div>

        {activeTab === "animatic" && (
          <AnimaticStudio
            scenes={scenes}
            onUpdateScene={handleUpdateScene}
            onOpenOmniWithPrompt={handleOpenOmniWithPrompt}
          />
        )}

        {activeTab === "omni" && (
          <ImageToVideoStudio externalPrompt={omniExternalPrompt} />
        )}

        {activeTab === "layers" && <LayeredSvgStudio />}

        {activeTab === "script" && (
          <StoryboardScriptView
            scenes={scenes}
            onSendToOmni={handleOpenOmniWithPrompt}
          />
        )}
      </main>
    </div>
  );
}

export default App;
