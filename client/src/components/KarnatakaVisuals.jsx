import React from 'react';

export function CivicCrest({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="crestCyan" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <path
        d="M32 4L54 13V30C54 44.5 44.4 55.2 32 60C19.6 55.2 10 44.5 10 30V13L32 4Z"
        fill="#081A3E"
        stroke="url(#crestGold)"
        strokeWidth="2.4"
      />
      <path
        d="M32 10L48 17V30C48 41 40.8 49.4 32 53.3C23.2 49.4 16 41 16 30V17L32 10Z"
        fill="url(#crestCyan)"
        fillOpacity="0.16"
        stroke="#22D3EE"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Stylized Gandaberunda / Civic Dome Crest */}
      <path
        d="M22 39H42M24 39V30M29 39V28M35 39V28M40 39V30M20 30H44L32 19L20 30Z"
        stroke="url(#crestGold)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="15.5" r="2.5" fill="#22D3EE" />
      <path d="M23 44C26 46.5 38 46.5 41 44" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function VidhanaSoudhaBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {/* Twilight sky & radial aura */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 52% 40%, rgba(29, 78, 216, 0.36) 0%, rgba(7, 22, 51, 0.92) 58%, rgba(4, 13, 33, 1) 100%)'
        }}
      />
      {/* Illuminated Vidhana Soudha Architectural Silhouette */}
      <svg
        viewBox="0 0 1440 520"
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1120px] max-w-none opacity-45"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="vsGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0B2149" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="vsReflect" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#040D21" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Horizon glow */}
        <ellipse cx="720" cy="360" rx="460" ry="70" fill="#F59E0B" fillOpacity="0.12" />
        {/* Main Building Base */}
        <g fill="#0A1D42" stroke="#FBBF24" strokeOpacity="0.55" strokeWidth="1.2">
          {/* Central Dome */}
          <path d="M675 185 C675 135, 765 135, 765 185 Z" fill="url(#vsGlow)" />
          <line x1="720" y1="120" x2="720" y2="148" stroke="#FCD34D" strokeWidth="2.4" />
          <circle cx="720" cy="118" r="4" fill="#FDE68A" />
          <rect x="655" y="185" width="130" height="30" rx="2" fill="#10295A" />
          {/* Side Domes */}
          <path d="M525 225 C525 195, 575 195, 575 225 Z" fill="url(#vsGlow)" />
          <path d="M865 225 C865 195, 915 195, 915 225 Z" fill="url(#vsGlow)" />
          <path d="M395 245 C395 222, 435 222, 435 245 Z" fill="url(#vsGlow)" />
          <path d="M1005 245 C1005 222, 1045 222, 1045 245 Z" fill="url(#vsGlow)" />
          {/* Facade Wings */}
          <rect x="350" y="245" width="740" height="115" fill="#0B1F47" />
          <rect x="630" y="215" width="180" height="145" fill="#0E2654" />
          {/* Illuminated Pillars & Arches */}
          {Array.from({ length: 24 }).map((_, i) => (
            <rect
              key={i}
              x={368 + i * 30}
              y={262}
              width="12"
              height="68"
              rx="6"
              fill="#F59E0B"
              fillOpacity={i >= 9 && i <= 14 ? 0.52 : 0.28}
              stroke="none"
            />
          ))}
          {/* Steps */}
          <rect x="590" y="360" width="260" height="14" fill="#16356B" />
          <rect x="560" y="374" width="320" height="14" fill="#102956" />
        </g>
        {/* Foreground Water Reflection */}
        <rect x="0" y="392" width="1440" height="128" fill="url(#vsReflect)" />
        {Array.from({ length: 18 }).map((_, i) => (
          <line
            key={i}
            x1={420 + (i % 5) * 40}
            y1={405 + i * 6}
            x2={1020 - (i % 4) * 45}
            y2={405 + i * 6}
            stroke="#FBBF24"
            strokeOpacity={0.18 - i * 0.008}
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
}

export function HampiChariotIllustration({ className = 'w-full h-full' }) {
  return (
    <svg viewBox="0 0 280 180" className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="hampiSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B224C" />
          <stop offset="65%" stopColor="#1E3A6D" />
          <stop offset="100%" stopColor="#7C4D1B" />
        </linearGradient>
        <linearGradient id="graniteGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="55%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill="url(#hampiSky)" />
      {/* Sun glow behind Hampi chariot */}
      <circle cx="80" cy="70" r="45" fill="#F59E0B" fillOpacity="0.22" />
      {/* Distant boulders */}
      <path d="M0 148 Q45 120 95 142 Q155 115 210 140 Q250 125 280 145 L280 180 L0 180 Z" fill="#172554" opacity="0.65" />
      {/* Stone Chariot Structure */}
      <g transform="translate(55, 38)" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="1">
        <rect x="28" y="62" width="114" height="32" rx="3" fill="url(#graniteGold)" />
        <rect x="42" y="34" width="86" height="28" rx="2" fill="url(#graniteGold)" />
        {/* Gopura Tower */}
        <path d="M56 34 L66 10 L104 10 L114 34 Z" fill="#B45309" />
        <rect x="74" y="2" width="22" height="9" rx="3" fill="#FCD34D" />
        {/* Pillars */}
        {[48, 66, 84, 102, 118].map((x) => (
          <rect key={x} x={x} y="37" width="5" height="24" fill="#FEF3C7" fillOpacity="0.5" />
        ))}
        {/* Carved Chariot Wheels */}
        <circle cx="54" cy="96" r="18" fill="#451A03" stroke="#FBBF24" strokeWidth="2.5" />
        <circle cx="54" cy="96" r="6" fill="#F59E0B" />
        <circle cx="118" cy="96" r="18" fill="#451A03" stroke="#FBBF24" strokeWidth="2.5" />
        <circle cx="118" cy="96" r="6" fill="#F59E0B" />
      </g>
      <rect x="0" y="148" width="280" height="32" fill="#07132D" fillOpacity="0.72" />
    </svg>
  );
}
