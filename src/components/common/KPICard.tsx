import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'emerald' | 'amber' | 'red' | 'blue' | 'purple' | 'slate';
  pills?: { label: string; value: number | string; color?: string }[];
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'emerald',
  pills,
  onClick
}) => {
  const variantStyles = {
    emerald: {
      border: 'border-emerald-800/40 hover:border-emerald-600/60',
      bg: 'bg-gradient-to-br from-emerald-950/30 via-slate-900/90 to-slate-950',
      text: 'text-emerald-400',
      iconBg: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50',
    },
    amber: {
      border: 'border-amber-800/40 hover:border-amber-600/60',
      bg: 'bg-gradient-to-br from-amber-950/30 via-slate-900/90 to-slate-950',
      text: 'text-amber-400',
      iconBg: 'bg-amber-900/40 text-amber-300 border-amber-700/50',
    },
    red: {
      border: 'border-red-800/40 hover:border-red-600/60',
      bg: 'bg-gradient-to-br from-red-950/30 via-slate-900/90 to-slate-950',
      text: 'text-red-400',
      iconBg: 'bg-red-900/40 text-red-300 border-red-700/50',
    },
    blue: {
      border: 'border-blue-800/40 hover:border-blue-600/60',
      bg: 'bg-gradient-to-br from-blue-950/30 via-slate-900/90 to-slate-950',
      text: 'text-blue-400',
      iconBg: 'bg-blue-900/40 text-blue-300 border-blue-700/50',
    },
    purple: {
      border: 'border-purple-800/40 hover:border-purple-600/60',
      bg: 'bg-gradient-to-br from-purple-950/30 via-slate-900/90 to-slate-950',
      text: 'text-purple-400',
      iconBg: 'bg-purple-900/40 text-purple-300 border-purple-700/50',
    },
    slate: {
      border: 'border-slate-800/60 hover:border-slate-700/80',
      bg: 'bg-gradient-to-br from-slate-900/60 via-slate-900/90 to-slate-950',
      text: 'text-slate-200',
      iconBg: 'bg-slate-800/60 text-slate-300 border-slate-700/50',
    },
  };

  const current = variantStyles[variant];

  return (
    <div
      onClick={onClick}
      className={`relative rounded-2xl border p-4 backdrop-blur-md transition-all duration-200 shadow-lg flex flex-col justify-between h-full ${current.border} ${current.bg} ${onClick ? 'cursor-pointer hover:scale-[1.01]' : ''}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
              {title}
            </p>
            <div className="flex items-baseline gap-2">
              <span className={`text-2xl lg:text-3xl font-black tracking-tight font-sans ${current.text}`}>
                {typeof value === 'number' ? value.toLocaleString('es-CO') : value}
              </span>
            </div>
            {subtitle && (
              <p className="text-[11px] text-slate-400 line-clamp-1">
                {subtitle}
              </p>
            )}
          </div>
          <div className={`p-2.5 rounded-xl border shadow-inner shrink-0 ${current.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </div>

      {pills && pills.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
          {pills.map((pill, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-950/70 border border-slate-800 text-slate-300 ${pill.color || ''}`}
            >
              <span className="text-slate-400">{pill.label}:</span>
              <span className="font-bold text-white">
                {typeof pill.value === 'number' ? pill.value.toLocaleString('es-CO') : pill.value}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
