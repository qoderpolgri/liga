export interface SceneBeat {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  title: string;
  speaker: string;
  dialogue: string;
  secondarySpeaker?: string;
  secondaryDialogue?: string;
  sfxLabel: string;
  cameraStyle: "sweep" | "duel" | "impact" | "knockout";
  slowMo: boolean;
  crop: {
    y: number;
    h: number;
  };
}

export const STORYBOARD_ASSET_PATH =
  "/assets/aistudio/36e276e8-6382-48c2-8407-e7720b9ccaad_9bd29dbc.png";

export const TOTAL_DURATION_SEC = 13;

export const INITIAL_SCENE_BEATS: SceneBeat[] = [
  {
    id: "scene-1",
    label: "0–3 Detik",
    startSec: 0,
    endSec: 3,
    title: "Masuk Arena Liga Janda",
    speaker: "Komentator",
    dialogue: "HARI INI! META MELAWAN GOOGLE! SIAPA YANG PALING BERKUASA?!",
    sfxLabel: "Bel Ring & Sorakan Penonton",
    cameraStyle: "sweep",
    slowMo: false,
    crop: { y: 0.005, h: 0.252 },
  },
  {
    id: "scene-2",
    label: "3–6 Detik",
    startSec: 3,
    endSec: 6,
    title: "Adu Mulut Panas",
    speaker: "Mark Zuckerberg",
    dialogue: "Kamu cuma mesin pencari!",
    secondarySpeaker: "Larry Page",
    secondaryDialogue: "Setidaknya aku bisa menemukan jati diriku!",
    sfxLabel: "Ketegangan Arena",
    cameraStyle: "duel",
    slowMo: false,
    crop: { y: 0.264, h: 0.207 },
  },
  {
    id: "scene-3",
    label: "6–10 Detik",
    startSec: 6,
    endSec: 10,
    title: "Jurus Kocak & Gerak Lambat",
    speaker: "Mark Zuckerberg",
    dialogue: "HANTAMAN METAVERSE!",
    secondarySpeaker: "Larry Page",
    secondaryDialogue: "SERANGAN GOOGLE SEARCH!",
    sfxLabel: "Desingan & Pukulan Komedi",
    cameraStyle: "impact",
    slowMo: true,
    crop: { y: 0.478, h: 0.254 },
  },
  {
    id: "scene-4",
    label: "10–13 Detik",
    startSec: 10,
    endSec: 13,
    title: "Dua-Duanya Tumbang",
    speaker: "Komentator",
    dialogue: "DUA-DUANYA TUMBANG! INI PERTARUNGAN PALING GILA SEPANJANG SEJARAH!",
    sfxLabel: "Gedebuk Ring & Peluit Wasit",
    cameraStyle: "knockout",
    slowMo: true,
    crop: { y: 0.74, h: 0.255 },
  },
];

export const FULL_HOLLYWOOD_PROMPT_ID = `Buat video berdurasi 13 detik rasio vertikal 9:16 dengan konsep pertarungan gulat kocak dan spektakuler ala Liga Janda, gaya sinematik film Hollywood 4K, pencahayaan dramatis arena gulat penuh penonton histeris, kamera bergerak dinamis, gerak lambat saat benturan, dan ekspresi wajah kocak. Seluruh dialog dan komentar wajib bahasa Indonesia:
- Detik 0–3: Mark Zuckerberg (singlet biru Meta) dan Larry Page (singlet putih Google) memasuki arena gulat dengan gaya sok jago. Penonton bersorak histeris. Komentator berteriak: "HARI INI! META MELAWAN GOOGLE! SIAPA YANG PALING BERKUASA?!"
- Detik 3–6: Zuckerberg berwajah datar berkata, "Kamu cuma mesin pencari!" Larry Page membalas sambil menunjuk, "Setidaknya aku bisa menemukan jati diriku!"
- Detik 6–10: Pertarungan dimulai dengan gerakan cepat, lebay, dan efek pukulan komedi! Zuckerberg melancarkan "HANTAMAN METAVERSE!" dan Larry Page membalas "SERANGAN GOOGLE SEARCH!" dengan gerak lambat dramatis.
- Detik 10–13: Keduanya terpental dan jatuh tumbang bersamaan di atas matras ring. Wasit berwajah syok kebingungan. Komentator berteriak: "DUA-DUANYA TUMBANG! INI PERTARUNGAN PALING GILA SEPANJANG SEJARAH!"`;
