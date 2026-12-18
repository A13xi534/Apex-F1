import React from 'react';

/** Converts regional indicator emoji (e.g. 🇫🇷) or ISO code ('FR') to uppercase 2-letter ISO code */
export function normalizeCountryCode(input?: string | null): string {
  if (!input) return 'UN';
  const trimmed = input.trim();
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();

  // Convert Unicode Regional Indicator pair (0x1F1E6..0x1F1FF) -> ASCII 'A'..'Z'
  const cps = Array.from(trimmed).map((ch) => ch.codePointAt(0) ?? 0);
  const letters = cps
    .filter((cp) => cp >= 0x1f1e6 && cp <= 0x1f1ff)
    .map((cp) => String.fromCharCode(65 + (cp - 0x1f1e6)));
  if (letters.length === 2) return letters.join('');

  return 'UN';
}

interface CountryFlagProps {
  code?: string | null;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  xs: 'w-4 h-[11px]',
  sm: 'w-5 h-[13px]',
  md: 'w-6 h-4',
  lg: 'w-8 h-[21px]',
};

export const CountryFlag: React.FC<CountryFlagProps> = ({ code, className = '', size = 'sm' }) => {
  const iso = normalizeCountryCode(code);

  const renderSvgContent = () => {
    switch (iso) {
      case 'FR':
        return (
          <>
            <rect width="10" height="20" x="0" fill="#002395" />
            <rect width="10" height="20" x="10" fill="#FFFFFF" />
            <rect width="10" height="20" x="20" fill="#ED2939" />
          </>
        );
      case 'IT':
        return (
          <>
            <rect width="10" height="20" x="0" fill="#009246" />
            <rect width="10" height="20" x="10" fill="#FFFFFF" />
            <rect width="10" height="20" x="20" fill="#CE2B37" />
          </>
        );
      case 'BE':
        return (
          <>
            <rect width="10" height="20" x="0" fill="#111111" />
            <rect width="10" height="20" x="10" fill="#FDDA24" />
            <rect width="10" height="20" x="20" fill="#EF3340" />
          </>
        );
      case 'IE':
        return (
          <>
            <rect width="10" height="20" x="0" fill="#169B62" />
            <rect width="10" height="20" x="10" fill="#FFFFFF" />
            <rect width="10" height="20" x="20" fill="#FF883E" />
          </>
        );
      case 'MX':
        return (
          <>
            <rect width="10" height="20" x="0" fill="#006847" />
            <rect width="10" height="20" x="10" fill="#FFFFFF" />
            <rect width="10" height="20" x="20" fill="#CE1126" />
            <circle cx="15" cy="10" r="2.2" fill="#8B5A2B" />
          </>
        );
      case 'NL':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#AE1C28" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#21468B" />
          </>
        );
      case 'DE':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#111111" />
            <rect width="30" height="6.7" y="6.65" fill="#DD0000" />
            <rect width="30" height="6.7" y="13.3" fill="#FFCE00" />
          </>
        );
      case 'AT':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#ED2939" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#ED2939" />
          </>
        );
      case 'HU':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#CD2A3E" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#436F4D" />
          </>
        );
      case 'BG':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="6.65" fill="#00966E" />
            <rect width="30" height="6.7" y="13.3" fill="#D62612" />
          </>
        );
      case 'ES':
        return (
          <>
            <rect width="30" height="5" y="0" fill="#AA151B" />
            <rect width="30" height="10" y="5" fill="#F1BF00" />
            <rect width="30" height="5" y="15" fill="#AA151B" />
            <rect width="3" height="4" x="7" y="8" fill="#AA151B" rx="0.5" />
          </>
        );
      case 'MC':
        return (
          <>
            <rect width="30" height="10" y="0" fill="#CE1126" />
            <rect width="30" height="10" y="10" fill="#FFFFFF" />
          </>
        );
      case 'SG':
        return (
          <>
            <rect width="30" height="10" y="0" fill="#EF3340" />
            <rect width="30" height="10" y="10" fill="#FFFFFF" />
            <circle cx="7" cy="5" r="3" fill="#FFFFFF" />
            <circle cx="8.3" cy="5" r="2.5" fill="#EF3340" />
          </>
        );
      case 'CH':
        return (
          <>
            <rect width="30" height="20" fill="#D52B1E" />
            <rect width="4" height="12" x="13" y="4" fill="#FFFFFF" />
            <rect width="12" height="4" x="9" y="8" fill="#FFFFFF" />
          </>
        );
      case 'JP':
        return (
          <>
            <rect width="30" height="20" fill="#FFFFFF" />
            <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
          </>
        );
      case 'CN':
        return (
          <>
            <rect width="30" height="20" fill="#DE2910" />
            <circle cx="6.5" cy="6" r="2.5" fill="#FFDE00" />
            <circle cx="11.5" cy="3.5" r="0.9" fill="#FFDE00" />
            <circle cx="13" cy="6" r="0.9" fill="#FFDE00" />
            <circle cx="11.5" cy="8.5" r="0.9" fill="#FFDE00" />
          </>
        );
      case 'GB':
        return (
          <>
            <rect width="30" height="20" fill="#012169" />
            <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="3.8" />
            <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
            <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="5.5" />
            <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.2" />
          </>
        );
      case 'US':
        return (
          <>
            <rect width="30" height="20" fill="#FFFFFF" />
            {[0, 3.1, 6.2, 9.3, 12.4, 15.5, 18.5].map((y, i) => (
              <rect key={i} width="30" height="1.6" y={y} fill="#B22234" />
            ))}
            <rect width="13" height="10.8" fill="#3C3B6E" />
            <circle cx="3.5" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="6.5" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="9.5" cy="3" r="0.8" fill="#FFFFFF" />
            <circle cx="5" cy="5.5" r="0.8" fill="#FFFFFF" />
            <circle cx="8" cy="5.5" r="0.8" fill="#FFFFFF" />
            <circle cx="3.5" cy="8" r="0.8" fill="#FFFFFF" />
            <circle cx="6.5" cy="8" r="0.8" fill="#FFFFFF" />
            <circle cx="9.5" cy="8" r="0.8" fill="#FFFFFF" />
          </>
        );
      case 'CA':
        return (
          <>
            <rect width="8" height="20" x="0" fill="#FF0000" />
            <rect width="14" height="20" x="8" fill="#FFFFFF" />
            <rect width="8" height="20" x="22" fill="#FF0000" />
            <polygon points="15,4.5 16.5,8.5 19.5,8 17.5,11 18.5,13 15.5,12.5 15.5,15.5 14.5,15.5 14.5,12.5 11.5,13 12.5,11 10.5,8 13.5,8.5" fill="#FF0000" />
          </>
        );
      case 'AU':
      case 'NZ':
        return (
          <>
            <rect width="30" height="20" fill="#00008B" />
            <path d="M0,0 L14,9 M14,0 L0,9" stroke="#FFFFFF" strokeWidth="2.2" />
            <path d="M0,0 L14,9 M14,0 L0,9" stroke="#C8102E" strokeWidth="1" />
            <path d="M7,0 V9 M0,4.5 H14" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M7,0 V9 M0,4.5 H14" stroke="#C8102E" strokeWidth="1.6" />
            <circle cx="22" cy="6" r="1.4" fill={iso === 'NZ' ? '#EF4444' : '#FFFFFF'} />
            <circle cx="25" cy="10" r="1.2" fill={iso === 'NZ' ? '#EF4444' : '#FFFFFF'} />
            <circle cx="21" cy="14" r="1.5" fill={iso === 'NZ' ? '#EF4444' : '#FFFFFF'} />
            <circle cx="18" cy="10" r="1.1" fill={iso === 'NZ' ? '#EF4444' : '#FFFFFF'} />
          </>
        );
      case 'BR':
        return (
          <>
            <rect width="30" height="20" fill="#009B3A" />
            <polygon points="15,2.5 27,10 15,17.5 3,10" fill="#FEDF00" />
            <circle cx="15" cy="10" r="4.2" fill="#002776" />
            <path d="M11.2,9.2 Q15,11 18.8,10.2" stroke="#FFFFFF" strokeWidth="1" fill="none" />
          </>
        );
      case 'AR':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#74ACDF" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#74ACDF" />
            <circle cx="15" cy="10" r="2.2" fill="#F6B40E" />
          </>
        );
      case 'TH':
        return (
          <>
            <rect width="30" height="3.3" y="0" fill="#A51931" />
            <rect width="30" height="3.3" y="3.3" fill="#FFFFFF" />
            <rect width="30" height="6.8" y="6.6" fill="#2D2A4A" />
            <rect width="30" height="3.3" y="13.4" fill="#FFFFFF" />
            <rect width="30" height="3.3" y="16.7" fill="#A51931" />
          </>
        );
      case 'BH':
        return (
          <>
            <rect width="30" height="20" fill="#CE1126" />
            <polygon points="0,0 9,0 12,2.5 9,5 12,7.5 9,10 12,12.5 9,15 12,17.5 9,20 0,20" fill="#FFFFFF" />
          </>
        );
      case 'QA':
        return (
          <>
            <rect width="30" height="20" fill="#8A1538" />
            <polygon points="0,0 8.5,0 11,2 8.5,4 11,6 8.5,8 11,10 8.5,12 11,14 8.5,16 11,18 8.5,20 0,20" fill="#FFFFFF" />
          </>
        );
      case 'SA':
        return (
          <>
            <rect width="30" height="20" fill="#006C35" />
            <rect width="16" height="2" x="7" y="8" fill="#FFFFFF" rx="1" />
            <rect width="12" height="1.2" x="9" y="12.5" fill="#FFFFFF" rx="0.6" />
          </>
        );
      case 'AE':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#00732F" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#111111" />
            <rect width="8" height="20" x="0" fill="#FF0000" />
          </>
        );
      case 'AZ':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#00B5E2" />
            <rect width="30" height="6.7" y="6.65" fill="#EF3340" />
            <rect width="30" height="6.7" y="13.3" fill="#509E2F" />
            <circle cx="14.5" cy="10" r="2.1" fill="#FFFFFF" />
            <circle cx="15.3" cy="10" r="1.7" fill="#EF3340" />
          </>
        );
      case 'FI':
        return (
          <>
            <rect width="30" height="20" fill="#FFFFFF" />
            <rect width="5" height="20" x="8" fill="#003580" />
            <rect width="30" height="5" y="7.5" fill="#003580" />
          </>
        );
      case 'SE':
        return (
          <>
            <rect width="30" height="20" fill="#006AA7" />
            <rect width="4.5" height="20" x="8.5" fill="#FECC02" />
            <rect width="30" height="4.5" y="7.75" fill="#FECC02" />
          </>
        );
      case 'NO':
        return (
          <>
            <rect width="30" height="20" fill="#BA0C2F" />
            <rect width="6" height="20" x="8" fill="#FFFFFF" />
            <rect width="30" height="6" y="7" fill="#FFFFFF" />
            <rect width="3.4" height="20" x="9.3" fill="#00205B" />
            <rect width="30" height="3.4" y="8.3" fill="#00205B" />
          </>
        );
      case 'DK':
        return (
          <>
            <rect width="30" height="20" fill="#C60C30" />
            <rect width="4" height="20" x="9" fill="#FFFFFF" />
            <rect width="30" height="4" y="8" fill="#FFFFFF" />
          </>
        );
      case 'CO':
        return (
          <>
            <rect width="30" height="10" y="0" fill="#FCD116" />
            <rect width="30" height="5" y="10" fill="#003893" />
            <rect width="30" height="5" y="15" fill="#CE1126" />
          </>
        );
      case 'CZ':
        return (
          <>
            <rect width="30" height="10" y="0" fill="#FFFFFF" />
            <rect width="30" height="10" y="10" fill="#D7141A" />
            <polygon points="0,0 14,10 0,20" fill="#11457E" />
          </>
        );
      case 'IN':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#FF9933" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#138808" />
            <circle cx="15" cy="10" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
          </>
        );
      case 'PY':
        return (
          <>
            <rect width="30" height="6.7" y="0" fill="#D52B1E" />
            <rect width="30" height="6.7" y="6.65" fill="#FFFFFF" />
            <rect width="30" height="6.7" y="13.3" fill="#0038A8" />
            <circle cx="15" cy="10" r="1.8" fill="#FACC15" />
          </>
        );
      default:
        return (
          <>
            <rect width="30" height="20" fill="#334155" />
            <text x="15" y="13" textAnchor="middle" fill="#F8FAFC" fontSize="9" fontWeight="700">
              {iso}
            </text>
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 30 20"
      aria-label={iso}
      className={`inline-block rounded-[2px] shadow-xs ring-1 ring-white/15 shrink-0 align-middle ${SIZE_MAP[size]} ${className}`}
    >
      {renderSvgContent()}
    </svg>
  );
};
