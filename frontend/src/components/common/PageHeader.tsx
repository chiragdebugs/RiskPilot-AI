import React from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  eyebrowTone?: 'cobalt' | 'emerald' | 'amber' | 'crimson' | 'neutral';
  actions?: React.ReactNode;
  headingId?: string;
}

const TONE_DOT: Record<NonNullable<PageHeaderProps['eyebrowTone']>, string> = {
  cobalt: 'bg-[#23479E]',
  emerald: 'bg-[#157A57]',
  amber: 'bg-[#B46914]',
  crimson: 'bg-[#C63636]',
  neutral: 'bg-[#5A5E67]',
};

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  eyebrowTone = 'cobalt',
  actions,
  headingId,
}) => {
  return (
    <div className="border-b border-[rgba(22,24,29,0.1)] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
      <div className="space-y-2.5 max-w-2xl">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[rgba(22,24,29,0.09)] font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A5E67]">
          <span className={`w-1.5 h-1.5 rounded-full ${TONE_DOT[eyebrowTone]}`} />
          <span>{eyebrow}</span>
        </span>
        <h1
          id={headingId}
          className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.03em] text-[#16181D] leading-[1.06]"
        >
          {title}
        </h1>
        <p className="text-sm text-[#5A5E67] leading-relaxed">
          {description}
        </p>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};
