import React, { useId } from 'react';
import { CarLiveryConfig, HelmetConfig } from '../types/f1';

export const CarLiveryTopDownSVG: React.FC<{
  livery: CarLiveryConfig;
  sponsorName: string;
  number: number;
}> = ({ livery, sponsorName, number }) => {
  const clipId = `carBodyClip-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 420 155" className="w-full max-w-[410px] h-auto">
      <defs>
        <clipPath id={clipId}>
          <path d="M 380 77 L 330 66 L 265 62 L 220 42 L 135 42 L 95 56 L 56 64 L 56 90 L 95 98 L 135 112 L 220 112 L 265 92 L 330 88 Z" />
        </clipPath>
      </defs>

      {/* Rear Wing */}
      <rect x="28" y="34" width="26" height="86" rx="4" fill={livery.secondary} stroke={livery.accent} strokeWidth="2" />
      <text x="41" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="900" transform="rotate(-90 41 80)" className="font-mono-num">
        {sponsorName.slice(0, 10).toUpperCase()}
      </text>

      {/* 4 Pirelli F1 Tires */}
      {[
        [72, 22, 46, 22],
        [72, 110, 46, 22],
        [280, 26, 44, 20],
        [280, 108, 44, 20],
      ].map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} rx="5" fill="#111827" stroke="#334155" strokeWidth="1.5" />
          <line x1={x + 6} y1={y + h / 2} x2={x + w - 6} y2={y + h / 2} stroke="#E10600" strokeWidth="1.5" strokeDasharray="4 3" />
        </g>
      ))}

      {/* Suspension Arms */}
      <line x1="95" y1="44" x2="115" y2="62" stroke="#475569" strokeWidth="3" />
      <line x1="95" y1="110" x2="115" y2="92" stroke="#475569" strokeWidth="3" />
      <line x1="302" y1="46" x2="292" y2="68" stroke="#475569" strokeWidth="3" />
      <line x1="302" y1="108" x2="292" y2="86" stroke="#475569" strokeWidth="3" />

      {/* Front Wing */}
      <path d="M 358 32 L 392 44 L 396 77 L 392 110 L 358 122 L 352 108 L 368 77 L 352 46 Z" fill={livery.secondary} stroke={livery.accent} strokeWidth="2" />

      {/* Main Chassis & Sidepods */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="45" y="35" width="345" height="85" fill={livery.primary} />
        {livery.pattern === 'MODERN' && (
          <>
            <path d="M 55 40 L 210 40 L 165 77 L 210 114 L 55 114 Z" fill={livery.secondary} />
            <path d="M 215 42 L 240 42 L 195 77 L 240 112 L 215 112 L 172 77 Z" fill={livery.accent} />
          </>
        )}
        {livery.pattern === 'RACING_STRIPE' && (
          <>
            <rect x="50" y="68" width="335" height="18" fill={livery.secondary} />
            <rect x="50" y="74" width="335" height="6" fill={livery.accent} />
          </>
        )}
        {livery.pattern === 'CARBON_STEALTH' && (
          <>
            <rect x="115" y="38" width="125" height="22" fill="#090B10" />
            <rect x="115" y="94" width="125" height="22" fill="#090B10" />
            <line x1="115" y1="60" x2="365" y2="73" stroke={livery.accent} strokeWidth="4" />
            <line x1="115" y1="94" x2="365" y2="81" stroke={livery.accent} strokeWidth="4" />
          </>
        )}
        {livery.pattern === 'RETRO_CHEVRON' && (
          <>
            <polygon points="100,40 180,77 100,114 140,114 220,77 140,40" fill={livery.secondary} />
            <polygon points="150,40 230,77 150,114 175,114 255,77 175,40" fill={livery.accent} />
          </>
        )}
      </g>

      {/* Chassis Outline */}
      <path
        d="M 380 77 L 330 66 L 265 62 L 220 42 L 135 42 L 95 56 L 56 64 L 56 90 L 95 98 L 135 112 L 220 112 L 265 92 L 330 88 Z"
        fill="none"
        stroke="#0F172A"
        strokeWidth="2.5"
      />

      {/* Sidepod Sponsor Text */}
      <text x="180" y="57" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900" className="font-mono-num">
        {sponsorName.slice(0, 12).toUpperCase()}
      </text>
      <text x="180" y="103" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900" className="font-mono-num">
        {sponsorName.slice(0, 12).toUpperCase()}
      </text>

      {/* Cockpit + Halo */}
      <ellipse cx="215" cy="77" rx="26" ry="12" fill="#07090E" stroke="#334155" strokeWidth="2" />
      <path d="M 192 77 C 215 65, 240 69, 250 77 C 240 85, 215 89, 192 77" fill="none" stroke={livery.accent} strokeWidth="3" />
      <line x1="230" y1="77" x2="252" y2="77" stroke={livery.accent} strokeWidth="3" />

      {/* Nose Driver Number */}
      <text x="328" y="81" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900" className="font-mono-num">
        #{number}
      </text>
    </svg>
  );
};

export const HelmetPreviewSVG: React.FC<{
  config: HelmetConfig;
  number?: number;
  sponsorText?: string;
  size?: 'sm' | 'lg';
}> = ({ config, number = 21, sponsorText, size = 'lg' }) => {
  const dim = size === 'sm' ? 'w-16 h-14' : 'w-full max-w-[340px] h-[240px]';
  const reactId = useId().replace(/:/g, '');
  const uid = `${config.primary}-${config.pattern}-${reactId}`.replace(/[^a-zA-Z0-9-]/g, '');
  return (
    <svg viewBox="0 0 280 210" className={`${dim} drop-shadow-[0_18px_32px_rgba(0,0,0,0.65)]`}>
      <defs>
        <clipPath id={`hsClip-${uid}`}>
          <path d="M 48 136 C 30 98, 46 34, 128 22 C 198 14, 236 56, 240 112 C 242 150, 222 170, 180 176 L 82 176 C 62 173, 53 158, 48 136 Z" />
        </clipPath>
        <radialGradient id={`shellShade-${uid}`} cx="36%" cy="24%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.52" />
        </radialGradient>
        <linearGradient id={`visorGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="32%" stopColor="#0F172A" />
          <stop offset="68%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
        <linearGradient id={`spoilerGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <pattern id={`carbon-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#0B0F19" />
          <rect width="3" height="3" fill="#1E293B" />
          <rect x="3" y="3" width="3" height="3" fill="#1E293B" />
        </pattern>
      </defs>

      {/* Ambient Pedestal Glow */}
      {size === 'lg' && (
        <ellipse cx="144" cy="189" rx="92" ry="11" fill={config.primary} fillOpacity="0.22" />
      )}

      {/* Rear Aero Spoiler Lip */}
      <path
        d="M 48 64 L 22 72 L 32 106 L 54 96 Z"
        fill={`url(#spoilerGrad-${uid})`}
        stroke={config.accent}
        strokeWidth="1.6"
      />
      <path d="M 32 76 L 50 70" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" />

      {/* Main Helmet Shell Base */}
      <g clipPath={`url(#hsClip-${uid})`}>
        <rect x="20" y="10" width="240" height="185" fill={config.primary} />

        {/* Dynamic Pattern Layers */}
        {config.pattern === 'STRIPES' && (
          <>
            <path d="M 15 80 L 255 34 L 255 58 L 15 104 Z" fill={config.secondary} />
            <path d="M 15 108 L 255 62 L 255 71 L 15 117 Z" fill={config.accent} />
            <path d="M 15 123 L 255 77 L 255 81 L 15 127 Z" fill="#FFFFFF" fillOpacity="0.6" />
            <path d="M 15 144 L 255 122 L 255 186 L 15 186 Z" fill={config.secondary} />
          </>
        )}
        {config.pattern === 'CHEVRON' && (
          <>
            <polygon points="18,182 118,58 206,182" fill={config.secondary} />
            <polygon points="56,182 128,88 182,182" fill={config.accent} />
            <polygon points="88,182 132,118 164,182" fill={config.primary} />
            <path d="M 36 42 L 166 36 L 136 62 L 28 68 Z" fill={config.accent} />
            <path d="M 48 48 L 152 43" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2.5" />
          </>
        )}
        {config.pattern === 'HALO' && (
          <>
            <ellipse cx="132" cy="34" rx="92" ry="29" fill={config.secondary} />
            <ellipse cx="132" cy="39" rx="76" ry="15" fill="none" stroke={config.accent} strokeWidth="6" />
            <ellipse cx="132" cy="39" rx="68" ry="11" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
            <rect x="28" y="146" width="228" height="40" fill={`url(#carbon-${uid})`} />
            <line x1="28" y1="146" x2="256" y2="146" stroke={config.accent} strokeWidth="3.5" />
          </>
        )}
        {config.pattern === 'FLAME' && (
          <>
            <path d="M 20 132 Q 92 72, 148 112 T 250 84 L 250 186 L 20 186 Z" fill={config.secondary} />
            <path d="M 20 118 Q 92 58, 152 98 T 250 72" fill="none" stroke={config.accent} strokeWidth="9" />
            <path d="M 20 107 Q 92 48, 152 88 T 250 62" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2.5" />
          </>
        )}
        {config.pattern === 'CARBON_WING' && (
          <>
            <path d="M 20 18 L 178 18 L 116 116 L 20 138 Z" fill={`url(#carbon-${uid})`} />
            <path d="M 116 116 L 255 62 L 255 76 L 106 130 Z" fill={config.accent} />
            <path d="M 20 138 L 255 128 L 255 186 L 20 186 Z" fill={config.secondary} />
            <path d="M 52 54 L 146 38 L 128 60 L 42 74 Z" fill={config.accent} fillOpacity="0.88" />
          </>
        )}
        {config.pattern === 'APEX_STAR' && (
          <>
            <path d="M 24 148 L 255 122 L 255 188 L 24 188 Z" fill={`url(#carbon-${uid})`} />
            <path d="M 16 112 L 154 20 L 210 20 L 40 136 Z" fill={config.secondary} />
            <path d="M 38 134 L 212 20 L 232 20 L 58 140 Z" fill={config.accent} />
            <polygon
              points="108,82 114,96 129,96 117,105 121,119 108,110 95,119 99,105 87,96 102,96"
              fill="#FFFFFF"
              fillOpacity="0.92"
              stroke={config.accent}
              strokeWidth="1.5"
            />
          </>
        )}

        {/* 3D Spherical Gloss Shading */}
        <rect x="20" y="10" width="240" height="185" fill={`url(#shellShade-${uid})`} />

        {/* Dual Specular Clearcoat Highlights */}
        <path
          d="M 70 50 C 108 26, 162 24, 198 44"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.48"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 88 57 C 118 40, 152 38, 178 49"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Shell Outer Bevel Contour */}
      <path
        d="M 48 136 C 30 98, 46 34, 128 22 C 198 14, 236 56, 240 112 C 242 150, 222 170, 180 176 L 82 176 C 62 173, 53 158, 48 136 Z"
        fill="none"
        stroke="#0F172A"
        strokeWidth="4.5"
      />
      <path
        d="M 52 134 C 36 100, 50 39, 129 27 C 195 19, 231 58, 235 112"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Top Air Intake Scoops */}
      <ellipse cx="102" cy="30" rx="11" ry="4" fill="#090B10" stroke="#475569" strokeWidth="1.2" transform="rotate(-10 102 30)" />
      <ellipse cx="136" cy="24" rx="11" ry="4" fill="#090B10" stroke="#475569" strokeWidth="1.2" transform="rotate(-4 136 24)" />

      {/* Mirrored Iridium Visor */}
      <path
        d="M 146 76 C 186 74, 222 80, 236 98 C 238 117, 228 128, 210 132 L 148 128 C 136 114, 136 92, 146 76 Z"
        fill={`url(#visorGrad-${uid})`}
        stroke="#090B10"
        strokeWidth="4"
      />
      {/* Visor Diagonal Reflection Streaks */}
      <path d="M 156 122 L 180 81 L 194 82 L 170 124 Z" fill="#FFFFFF" fillOpacity="0.22" />
      <path d="M 180 125 L 200 86 L 206 87 L 186 126 Z" fill="#FFFFFF" fillOpacity="0.14" />
      {/* Visor Pivot Screw & Tear-Off Tab */}
      <circle cx="144" cy="103" r="6" fill="#1E293B" stroke={config.accent} strokeWidth="2" />
      <circle cx="144" cy="103" r="2" fill="#94A3B8" />
      <rect x="220" y="106" width="8" height="4" rx="1" fill="#F8FAFC" fillOpacity="0.85" />

      {/* Visor Strip Sponsor Banner */}
      <path
        d="M 148 77 C 184 75, 214 81, 232 94 L 226 101 C 209 90, 182 85, 146 86 Z"
        fill={config.accent}
      />
      {size === 'lg' && sponsorText && (
        <text
          x="186"
          y="84"
          textAnchor="middle"
          fill="#090B10"
          fontSize="6.4"
          fontWeight="900"
          className="font-mono-num"
        >
          {sponsorText.slice(0, 12).toUpperCase()}
        </text>
      )}

      {/* Sculpted Chin Guard Vents */}
      <path d="M 164 148 L 222 142 L 216 154 L 166 158 Z" fill="#090B10" stroke="#334155" strokeWidth="1.2" />
      <line x1="176" y1="147" x2="174" y2="157" stroke="#475569" strokeWidth="1.2" />
      <line x1="192" y1="145" x2="190" y2="155" stroke="#475569" strokeWidth="1.2" />
      <line x1="208" y1="143" x2="206" y2="153" stroke="#475569" strokeWidth="1.2" />

      {/* Driver Number Plate */}
      <rect x="74" y="114" width="44" height="27" rx="7" fill="#090B10" stroke={config.accent} strokeWidth="2.2" />
      <text
        x="96"
        y="133"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="15"
        fontWeight="900"
        className="font-mono-num"
      >
        #{number}
      </text>

      {/* Bottom Neck Collar Trim */}
      <path d="M 78 171 L 186 171 C 194 171, 200 166, 204 162" fill="none" stroke={config.accent} strokeWidth="2.5" strokeOpacity="0.85" />
    </svg>
  );
};

/* Bespoke 3D-Shaded Trophy SVGs — including the authentic mini Tire/Wheel Pole Position Award! */
export const TrophyIconSVG: React.FC<{ type: string }> = ({ type }) => {
  if (type === 'POLE') {
    // Authentic Pirelli-Style Mini Slick Wheel "Trophée Roue Pole Position"
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0 drop-shadow-[0_6px_14px_rgba(168,85,247,0.45)]">
        <defs>
          <radialGradient id="tireRubber" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#111827" />
            <stop offset="100%" stopColor="#030712" />
          </radialGradient>
          <radialGradient id="wheelRim" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="55%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#1E293B" />
          </radialGradient>
        </defs>
        {/* Carbon Base Plinth */}
        <path d="M 16 69 L 64 69 L 68 76 L 12 76 Z" fill="#1E293B" stroke="#A855F7" strokeWidth="1.2" />
        <rect x="24" y="64" width="32" height="5" rx="1.5" fill="#0F172A" />
        <text x="40" y="74.5" textAnchor="middle" fill="#E9D5FF" fontSize="5" fontWeight="900" className="font-mono-num">POLE P1</text>
        {/* Tire Body */}
        <circle cx="40" cy="36" r="28" fill="url(#tireRubber)" stroke="#090B10" strokeWidth="2" />
        {/* Soft Compound Red Sidewall Ring */}
        <circle cx="40" cy="36" r="22" fill="none" stroke="#E10600" strokeWidth="2.8" strokeDasharray="36 8 36 8" />
        <circle cx="40" cy="36" r="18" fill="none" stroke="#9333EA" strokeWidth="0.9" strokeOpacity="0.65" />
        {/* Metallic 10-Spoke Rim */}
        <circle cx="40" cy="36" r="14.5" fill="url(#wheelRim)" stroke="#0F172A" strokeWidth="1.4" />
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
          <line
            key={deg}
            x1="40"
            y1="36"
            x2={40 + Math.cos((deg * Math.PI) / 180) * 13}
            y2={36 + Math.sin((deg * Math.PI) / 180) * 13}
            stroke="#0F172A"
            strokeWidth="1.8"
          />
        ))}
        {/* Center Lock Nut */}
        <circle cx="40" cy="36" r="4.5" fill="#E10600" stroke="#F8FAFC" strokeWidth="1.2" />
        <circle cx="40" cy="36" r="1.6" fill="#0F172A" />
        {/* Gloss Highlight */}
        <path d="M 22 20 A 22 22 0 0 1 56 18" fill="none" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'TITLE') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0 drop-shadow-[0_6px_16px_rgba(245,158,11,0.55)]">
        <defs>
          <linearGradient id="goldTitle" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>
        <path d="M 18 68 L 62 68 L 66 76 L 14 76 Z" fill="#1E293B" stroke="#FACC15" strokeWidth="1.2" />
        <rect x="26" y="60" width="28" height="8" rx="1.5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1" />
        <path d="M 33 60 L 36 42 L 44 42 L 47 60 Z" fill="url(#goldTitle)" />
        <path d="M 20 14 L 60 14 L 54 38 C 52 44, 46 46, 40 46 C 34 46, 28 44, 26 38 Z" fill="url(#goldTitle)" stroke="#FEF08A" strokeWidth="1.2" />
        <path d="M 20 18 C 9 18, 9 36, 25 35" fill="none" stroke="url(#goldTitle)" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 60 18 C 71 18, 71 36, 55 35" fill="none" stroke="url(#goldTitle)" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="40,19 42.5,25 49,25 43.8,29 45.8,35 40,31.2 34.2,35 36.2,29 31,25 37.5,25" fill="#FFFFFF" fillOpacity="0.92" />
        <text x="40" y="74" textAnchor="middle" fill="#FDE68A" fontSize="5" fontWeight="900" className="font-mono-num">WDC #1</text>
      </svg>
    );
  }

  if (type === 'WIN') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0 drop-shadow-[0_6px_14px_rgba(250,204,21,0.45)]">
        <defs>
          <linearGradient id="goldCup" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#EAB308" />
            <stop offset="100%" stopColor="#854D0E" />
          </linearGradient>
        </defs>
        <path d="M 20 68 L 60 68 L 64 75 L 16 75 Z" fill="#1E293B" stroke="#EAB308" strokeWidth="1" />
        <rect x="35" y="45" width="10" height="17" fill="url(#goldCup)" />
        <rect x="27" y="61" width="26" height="7" rx="2" fill="url(#goldCup)" />
        <path d="M 22 14 L 58 14 L 52 40 C 50 45, 45 47, 40 47 C 35 47, 30 45, 28 40 Z" fill="url(#goldCup)" />
        <path d="M 22 18 C 12 20, 12 34, 27 34" fill="none" stroke="url(#goldCup)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 58 18 C 68 20, 68 34, 53 34" fill="none" stroke="url(#goldCup)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 29 19 L 33 38" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
        <text x="40" y="73.5" textAnchor="middle" fill="#FEF08A" fontSize="5" fontWeight="900" className="font-mono-num">WIN P1</text>
      </svg>
    );
  }

  if (type === 'RECORD') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0 drop-shadow-[0_6px_14px_rgba(16,185,129,0.4)]">
        <path d="M 18 68 L 62 68 L 66 75 L 14 75 Z" fill="#0F172A" stroke="#10B981" strokeWidth="1" />
        <circle cx="40" cy="36" r="24" fill="#0B1220" stroke="#10B981" strokeWidth="3" />
        <circle cx="40" cy="36" r="19" fill="none" stroke="#A855F7" strokeWidth="2.5" strokeDasharray="34 10" />
        <rect x="35" y="7" width="10" height="6" rx="2" fill="#10B981" />
        <line x1="40" y1="36" x2="50" y2="26" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
        <circle cx="40" cy="36" r="3.5" fill="#F8FAFC" />
        <text x="40" y="73.5" textAnchor="middle" fill="#6EE7B7" fontSize="5" fontWeight="900" className="font-mono-num">FLAP</text>
      </svg>
    );
  }

  // PODIUM Silver/Crystal Chalice
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0 drop-shadow-[0_6px_14px_rgba(56,189,248,0.4)]">
      <defs>
        <linearGradient id="silverPod" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>
      <path d="M 22 68 L 58 68 L 62 75 L 18 75 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
      <rect x="36" y="47" width="8" height="16" fill="url(#silverPod)" />
      <rect x="28" y="62" width="24" height="6" rx="1.5" fill="url(#silverPod)" />
      <path d="M 25 18 L 55 18 L 49 44 C 48 48, 44 49, 40 49 C 36 49, 32 48, 31 44 Z" fill="url(#silverPod)" />
      <path d="M 31 22 L 34 42" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.8" strokeLinecap="round" />
      <text x="40" y="73.5" textAnchor="middle" fill="#BAE6FD" fontSize="5" fontWeight="900" className="font-mono-num">PODIUM</text>
    </svg>
  );
};
