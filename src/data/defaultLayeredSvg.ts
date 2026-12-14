export const DEFAULT_LAYERED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">
  <defs>
    <linearGradient id="arenaBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B1120" />
      <stop offset="55%" stop-color="#1E1B4B" />
      <stop offset="100%" stop-color="#090D16" />
    </linearGradient>
    <linearGradient id="crimsonBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E11D48" />
      <stop offset="100%" stop-color="#BE123C" />
    </linearGradient>
  </defs>

  <g id="Latar Arena" data-layer-name="Latar Arena">
    <rect x="0" y="0" width="540" height="960" fill="url(#arenaBg)" />
    <ellipse cx="270" cy="760" rx="250" ry="70" fill="#1E293B" stroke="#334155" stroke-width="3" />
    <ellipse cx="270" cy="752" rx="200" ry="48" fill="#0F172A" />
  </g>

  <g id="Sorotan Lampu" data-layer-name="Sorotan Lampu">
    <polygon points="80,0 180,0 240,740 40,740" fill="#38BDF8" opacity="0.12" />
    <polygon points="360,0 460,0 500,740 300,740" fill="#F43F5E" opacity="0.14" />
    <circle cx="270" cy="360" r="190" fill="#F59E0B" opacity="0.08" />
  </g>

  <g id="Tali Ring Gulat" data-layer-name="Tali Ring Gulat">
    <line x1="20" y1="620" x2="520" y2="620" stroke="#E11D48" stroke-width="8" />
    <line x1="20" y1="665" x2="520" y2="665" stroke="#F8FAFC" stroke-width="8" />
    <line x1="20" y1="710" x2="520" y2="710" stroke="#2563EB" stroke-width="8" />
  </g>

  <g id="Lambang Kubu Petarung" data-layer-name="Lambang Kubu Petarung">
    <rect x="36" y="320" width="210" height="240" rx="14" fill="#172554" stroke="#38BDF8" stroke-width="3" />
    <text x="141" y="388" text-anchor="middle" fill="#38BDF8" font-family="Barlow Condensed, sans-serif" font-size="38" font-weight="700">META</text>
    <text x="141" y="432" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="18" font-weight="700">ZUCKERBERG</text>
    <text x="141" y="476" text-anchor="middle" fill="#93C5FD" font-family="Plus Jakarta Sans, sans-serif" font-size="14">Hantaman Metaverse!</text>

    <rect x="294" y="320" width="210" height="240" rx="14" fill="#3F1D28" stroke="#F59E0B" stroke-width="3" />
    <text x="399" y="388" text-anchor="middle" fill="#FBBF24" font-family="Barlow Condensed, sans-serif" font-size="38" font-weight="700">GOOGLE</text>
    <text x="399" y="432" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="18" font-weight="700">LARRY PAGE</text>
    <text x="399" y="476" text-anchor="middle" fill="#FDE68A" font-family="Plus Jakarta Sans, sans-serif" font-size="14">Serangan Google Search!</text>

    <circle cx="270" cy="440" r="38" fill="#E11D48" stroke="#FFFFFF" stroke-width="4" />
    <text x="270" y="452" text-anchor="middle" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="34" font-weight="700">VS</text>
  </g>

  <g id="Judul Utama Liga Janda" data-layer-name="Judul Utama Liga Janda">
    <rect x="44" y="56" width="452" height="84" rx="10" fill="url(#crimsonBand)" />
    <text x="270" y="113" text-anchor="middle" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="52" font-weight="700">LIGA JANDA</text>
    <text x="270" y="182" text-anchor="middle" fill="#F8FAFC" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="700">PERTARUNGAN RAKSASA TEKNOLOGI</text>
    <text x="270" y="214" text-anchor="middle" fill="#FBBF24" font-family="JetBrains Mono, monospace" font-size="16" font-weight="600">SPESIAL 13 DETIK • BAHASA INDONESIA</text>
  </g>

  <g id="Pita Komentator" data-layer-name="Pita Komentator">
    <rect x="32" y="800" width="476" height="112" rx="12" fill="#0F172A" stroke="#F59E0B" stroke-width="3" />
    <text x="270" y="844" text-anchor="middle" fill="#F59E0B" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="700">KOMENTATOR ARENA:</text>
    <text x="270" y="882" text-anchor="middle" fill="#FFFFFF" font-family="Barlow Condensed, sans-serif" font-size="26" font-weight="700">DUA-DUANYA TUMBANG PALING GILA!</text>
  </g>
</svg>`;
