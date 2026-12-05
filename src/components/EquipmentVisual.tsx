import { useState } from 'react';
import {
  Ear,
  Eye,
  Footprints,
  Hand,
  HardHat,
  Link2,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import type { Equipment, PpeType, Worker } from '../types';

function TechnicalBlueprintSvg({
  type,
  modelCode,
  cadLabel = 'TEXNIK ÇIZMA',
}: {
  type: Equipment['blueprintType'];
  modelCode: string;
  cadLabel?: string;
}) {
  return (
    <div className="relative h-full w-full bg-[#0D1628] flex flex-col items-center justify-center overflow-hidden select-none">
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${type}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#1E293B"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect width="320" height="200" fill={`url(#grid-${type})`} />
        <g stroke="#F59E0B" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {type === 'crusher' && (
            <>
              <rect x="64" y="42" width="192" height="118" rx="4" stroke="#64748B" />
              <polygon points="102,42 146,132 174,132 218,42" fill="#F59E0B" fillOpacity="0.08" />
              <line x1="120" y1="54" x2="152" y2="122" strokeDasharray="4 3" />
              <circle cx="88" cy="100" r="22" />
              <circle cx="88" cy="100" r="6" />
              <rect x="136" y="132" width="48" height="28" stroke="#94A3B8" />
            </>
          )}
          {type === 'conveyor' && (
            <>
              <line x1="48" y1="120" x2="272" y2="76" strokeWidth="2.4" />
              <line x1="48" y1="138" x2="272" y2="94" stroke="#94A3B8" />
              <circle cx="52" cy="129" r="10" />
              <circle cx="268" cy="85" r="10" />
              <circle cx="110" cy="118" r="5" stroke="#64748B" />
              <circle cx="160" cy="108" r="5" stroke="#64748B" />
              <circle cx="212" cy="98" r="5" stroke="#64748B" />
              <line x1="80" y1="132" x2="80" y2="165" stroke="#64748B" />
              <line x1="240" y1="100" x2="240" y2="165" stroke="#64748B" />
            </>
          )}
          {type === 'mill' && (
            <>
              <rect x="78" y="60" width="150" height="80" rx="8" fill="#F59E0B" fillOpacity="0.07" />
              <rect x="228" y="52" width="14" height="96" />
              <line x1="46" y1="100" x2="78" y2="100" strokeWidth="3" stroke="#94A3B8" />
              <line x1="242" y1="100" x2="274" y2="100" strokeWidth="3" stroke="#94A3B8" />
              <circle cx="122" cy="112" r="5" stroke="#94A3B8" />
              <circle cx="140" cy="118" r="5" stroke="#94A3B8" />
              <circle cx="156" cy="110" r="5" stroke="#94A3B8" />
              <circle cx="174" cy="118" r="5" stroke="#94A3B8" />
            </>
          )}
          {type === 'flotation' && (
            <>
              <rect x="58" y="74" width="60" height="82" rx="3" fill="#F59E0B" fillOpacity="0.06" />
              <rect x="130" y="74" width="60" height="82" rx="3" fill="#F59E0B" fillOpacity="0.06" />
              <rect x="202" y="74" width="60" height="82" rx="3" fill="#F59E0B" fillOpacity="0.06" />
              <line x1="88" y1="48" x2="88" y2="136" />
              <line x1="160" y1="48" x2="160" y2="136" />
              <line x1="232" y1="48" x2="232" y2="136" />
              <rect x="80" y="42" width="16" height="14" stroke="#94A3B8" />
              <rect x="152" y="42" width="16" height="14" stroke="#94A3B8" />
              <rect x="224" y="42" width="16" height="14" stroke="#94A3B8" />
            </>
          )}
          {type === 'pump' && (
            <>
              <circle cx="128" cy="112" r="36" fill="#F59E0B" fillOpacity="0.07" />
              <circle cx="128" cy="112" r="14" />
              <path d="M128 76 L128 42 L182 42" strokeWidth="2.4" />
              <line x1="48" y1="112" x2="92" y2="112" strokeWidth="2.4" />
              <rect x="190" y="88" width="74" height="48" rx="4" stroke="#94A3B8" />
              <line x1="164" y1="112" x2="190" y2="112" strokeWidth="3" />
            </>
          )}
          {type === 'crane' && (
            <>
              <rect x="34" y="54" width="252" height="18" fill="#F59E0B" fillOpacity="0.1" />
              <rect x="140" y="46" width="40" height="12" stroke="#94A3B8" />
              <line x1="152" y1="72" x2="152" y2="128" stroke="#94A3B8" />
              <line x1="168" y1="72" x2="168" y2="128" stroke="#94A3B8" />
              <rect x="148" y="128" width="24" height="16" rx="3" />
              <path d="M160 144 C160 158 148 160 148 152" strokeWidth="2.2" />
            </>
          )}
          {type === 'generic' && (
            <>
              <rect x="76" y="54" width="168" height="92" rx="6" fill="#F59E0B" fillOpacity="0.07" />
              <circle cx="160" cy="100" r="24" />
              <circle cx="160" cy="100" r="8" stroke="#94A3B8" />
            </>
          )}
        </g>
        <text
          x="160"
          y="186"
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          {modelCode} · {cadLabel}
        </text>
      </svg>
    </div>
  );
}

export function EquipmentImage({
  equipment,
  alt,
  className = 'h-48 w-full object-cover',
  cadLabel,
}: {
  equipment: Pick<Equipment, 'imageUrl' | 'blueprintType' | 'modelCode'>;
  alt: string;
  className?: string;
  cadLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !equipment.imageUrl) {
    return (
      <div className={className}>
        <TechnicalBlueprintSvg
          type={equipment.blueprintType}
          modelCode={equipment.modelCode}
          cadLabel={cadLabel}
        />
      </div>
    );
  }

  return (
    <img
      src={equipment.imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}

export function PpeIcon({
  type,
  className = 'w-3.5 h-3.5',
}: {
  type: PpeType;
  className?: string;
}) {
  switch (type) {
    case 'helmet':
      return <HardHat className={className} />;
    case 'respirator':
      return <Wind className={className} />;
    case 'earmuffs':
      return <Ear className={className} />;
    case 'dielectric_gloves':
      return <Hand className={className} />;
    case 'goggles':
      return <Eye className={className} />;
    case 'harness':
      return <Link2 className={className} />;
    case 'chemical_suit':
      return <ShieldAlert className={className} />;
    case 'boots':
      return <Footprints className={className} />;
  }
}

export function WorkerAvatar({
  worker,
  size = 44,
}: {
  worker: Worker;
  size?: number;
}) {
  const { bg, helmet, vest, skin } = worker.avatarTheme;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-lg border border-slate-300 dark:border-slate-700/80"
      role="img"
      aria-label={worker.name}
    >
      <rect width="64" height="64" rx="10" fill={bg} />
      {/* Subtle radial backlight */}
      <circle cx="32" cy="28" r="24" fill="#334155" fillOpacity="0.35" />
      {/* Shoulders & hi-vis safety vest */}
      <path d="M12 64 C12 49 20 43 32 43 C44 43 52 49 52 64 Z" fill="#0F172A" />
      <path d="M16 64 C16 51 22 45 32 45 C42 45 48 51 48 64 Z" fill={vest} />
      {/* Reflective vest stripes */}
      <rect x="22" y="48" width="3.5" height="16" fill="#E2E8F0" fillOpacity="0.85" />
      <rect x="38.5" y="48" width="3.5" height="16" fill="#E2E8F0" fillOpacity="0.85" />
      {/* Collar V */}
      <polygon points="27,44 37,44 32,54" fill="#1E293B" />
      {/* Neck */}
      <rect x="27.5" y="37" width="9" height="8" rx="3" fill={skin} />
      {/* Face */}
      <ellipse cx="32" cy="29" rx="11.5" ry="12" fill={skin} />
      {/* Eyes */}
      <circle cx="27.8" cy="29" r="1.4" fill="#0F172A" />
      <circle cx="36.2" cy="29" r="1.4" fill="#0F172A" />
      {/* Subtle smile */}
      <path d="M28.5 34.2 Q32 36.4 35.5 34.2" stroke="#7C4D3A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {/* Safety hard hat */}
      <path d="M18.5 23 C18.5 13 24.5 9 32 9 C39.5 9 45.5 13 45.5 23 Z" fill={helmet} />
      <rect x="29.5" y="9.2" width="5" height="11" rx="2" fill="#FFFFFF" fillOpacity="0.28" />
      {/* Hard hat brim */}
      <rect x="16" y="21.5" width="32" height="3.8" rx="1.9" fill={helmet} />
      <line x1="17" y1="24.5" x2="47" y2="24.5" stroke="#0B1120" strokeOpacity="0.3" strokeWidth="1" />
    </svg>
  );
}
