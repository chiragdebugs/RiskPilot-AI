import React from 'react';

interface RiskPilotLogoProps {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}

export const RiskPilotLogo: React.FC<RiskPilotLogoProps> = ({
  className = '',
  compact = false,
  inverted = false,
}) => {
  const textColor = inverted ? 'text-[#F6F4F0]' : 'text-[#16181D]';
  const monoColor = inverted ? 'text-[#A1A5AE]' : 'text-[#5A5E67]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Solid sculptural obsidian emblem matching VaultShield's bold geometric silhouette */}
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="9"
          fill={inverted ? '#F6F4F0' : '#16181D'}
        />
        {/* Bifurcated payment channel glyph */}
        <path
          d="M9.5 18H16.5L21 12.5H26.5"
          stroke={inverted ? '#16181D' : '#F6F4F0'}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 18L21 23.5H26.5"
          stroke="#4F8F72"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26.5" cy="12.5" r="2.2" fill="#E05D53" />
      </svg>

      {!compact && (
        <div className="flex items-baseline gap-1.5 leading-none">
          <span className={`font-display text-[20px] font-bold tracking-[-0.03em] ${textColor}`}>
            RiskPilot
          </span>
          <span className={`font-mono text-[10px] font-semibold tracking-[0.12em] uppercase ${monoColor}`}>
            AI
          </span>
        </div>
      )}
    </div>
  );
};
