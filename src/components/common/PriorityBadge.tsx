import React from 'react';
import { PriorityLevel } from '../../types/edan';

interface PriorityBadgeProps {
  level: PriorityLevel;
  showScore?: boolean;
  score?: number;
  className?: string;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ level, showScore = false, score, className = '' }) => {
  switch (level) {
    case 'ALTA':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-950/80 text-red-300 border border-red-800/80 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
          Alta Concentración
          {showScore && score !== undefined && <span className="opacity-80 font-mono text-[10px]">({score} pts)</span>}
        </span>
      );
    case 'MEDIA':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950/80 text-amber-300 border border-amber-800/80 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          Atención Intermedia
          {showScore && score !== undefined && <span className="opacity-80 font-mono text-[10px]">({score} pts)</span>}
        </span>
      );
    case 'BAJA':
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          Baja / Monitoreo
          {showScore && score !== undefined && <span className="opacity-80 font-mono text-[10px]">({score} pts)</span>}
        </span>
      );
    case 'SIN_AFECTACION':
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700/60 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          Sin Afectación Registrada
        </span>
      );
  }
};
