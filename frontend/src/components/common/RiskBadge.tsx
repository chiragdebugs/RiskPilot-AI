import React from 'react';
import type { RiskLevel, Decision } from '../../types';

interface RiskLevelBadgeProps {
  level: RiskLevel | string;
}

export const RiskLevelBadge: React.FC<RiskLevelBadgeProps> = ({ level }) => {
  switch (level) {
    case 'LOW':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#157A57]/10 text-[#116346] border border-[#157A57]/25">
          Low Risk
        </span>
      );
    case 'MEDIUM':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#B46914]/12 text-[#8E510C] border border-[#B46914]/30">
          Medium
        </span>
      );
    case 'HIGH':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#C63636]/10 text-[#A82828] border border-[#C63636]/28">
          High Risk
        </span>
      );
    case 'CRITICAL':
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#16181D] text-[#F6F4F0] border border-[#C63636]/60 shadow-xs">
          Critical
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#F1EEE8] text-[#5A5E67] border border-[rgba(22,24,29,0.12)]">
          {level}
        </span>
      );
  }
};

interface DecisionBadgeProps {
  decision: Decision | string;
}

export const DecisionBadge: React.FC<DecisionBadgeProps> = ({ decision }) => {
  switch (decision) {
    case 'APPROVE':
    case 'APPROVED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#157A57]/12 text-[#0F5D42] border border-[#157A57]/25">
          <span className="w-1.5 h-1.5 rounded-full bg-[#157A57]" />
          Approve
        </span>
      );
    case 'REVIEW':
    case 'PENDING':
    case 'VERIFICATION_REQUESTED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#B46914]/14 text-[#8C500B] border border-[#B46914]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#B46914]" />
          {decision === 'VERIFICATION_REQUESTED' ? 'MFA Verify' : 'Review'}
        </span>
      );
    case 'BLOCK':
    case 'BLOCKED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#C63636] text-[#F6F4F0] shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F6F4F0]" />
          Block
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#F1EEE8] text-[#5A5E67] border border-[rgba(22,24,29,0.12)]">
          {decision}
        </span>
      );
  }
};
