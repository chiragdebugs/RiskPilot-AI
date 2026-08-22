import React from 'react';
import type { RiskLevel, Decision } from '../../types';

interface RiskLevelBadgeProps {
  level: RiskLevel;
}

export const RiskLevelBadge: React.FC<RiskLevelBadgeProps> = ({ level }) => {
  switch (level) {
    case 'LOW':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#4E8752]/10 text-[#4E8752] border border-[#4E8752]/30">LOW RISK</span>;
    case 'MEDIUM':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#C28E38]/10 text-[#C28E38] border border-[#C28E38]/30">MEDIUM RISK</span>;
    case 'HIGH':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#A84332]/10 text-[#A84332] border border-[#A84332]/30">HIGH RISK</span>;
    case 'CRITICAL':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#D94132]/15 text-[#D94132] border border-[#D94132]/40">CRITICAL RISK</span>;
    default:
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#242424] text-[#C8C4BC] border border-[#3A3A3A]">{level}</span>;
  }
};

interface DecisionBadgeProps {
  decision: Decision | string;
}

export const DecisionBadge: React.FC<DecisionBadgeProps> = ({ decision }) => {
  switch (decision) {
    case 'APPROVE':
    case 'APPROVED':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#4E8752]/15 text-[#62A867] border border-[#4E8752]/30">APPROVE</span>;
    case 'REVIEW':
    case 'PENDING':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#C28E38]/15 text-[#E0A84D] border border-[#C28E38]/30">MANUAL REVIEW</span>;
    case 'BLOCK':
    case 'BLOCKED':
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#A84332]/15 text-[#C95340] border border-[#A84332]/30">BLOCK</span>;
    default:
      return <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold bg-[#242424] text-[#C8C4BC] border border-[#3A3A3A]">{decision}</span>;
  }
};
