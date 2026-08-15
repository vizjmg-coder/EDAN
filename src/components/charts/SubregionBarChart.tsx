import React from 'react';
import { SubregionSummary, SubregionName } from '../../types/edan';
import { Layers, ChevronRight } from 'lucide-react';

interface SubregionBarChartProps {
  data: SubregionSummary[];
  selectedSubregion: SubregionName | 'ALL';
  onSelectSubregion: (sub: SubregionName | 'ALL') => void;
}

export const SubregionBarChart: React.FC<SubregionBarChartProps> = ({
  data,
  selectedSubregion,
  onSelectSubregion,
}) => {
  const chartData = data.map(d => ({
    name: d.subregion,
    viviendas: d.viviendasTotal,
    colapsadas: d.viviendasColapsadas,
    educativo: d.educativo,
    afectados: d.municipiosAfectados,
    totalMunis: d.municipioCount,
    altas: d.altaPrioridadCount,
  }));

  const maxVal = Math.max(...chartData.map(d => d.viviendas), 1);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-sm flex flex-col justify-between h-[560px] lg:h-[580px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-800 shrink-0">
        <div>
          <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            Afectaciones por Subregión (9)
          </h3>
          <p className="text-xs text-slate-400">Distribución departamental de viviendas afectadas</p>
        </div>
        {selectedSubregion !== 'ALL' && (
          <button
            onClick={() => onSelectSubregion('ALL')}
            className="text-xs px-2.5 py-1 rounded-xl bg-emerald-950/90 border border-emerald-600 text-emerald-300 hover:bg-emerald-900 font-semibold transition"
          >
            Quitar filtro ({selectedSubregion})
          </button>
        )}
      </div>

      {/* List of 9 Subregions */}
      <div className="flex-1 flex flex-col justify-between py-2 space-y-1.5 overflow-hidden">
        {chartData.map((item) => {
          const isSelected = selectedSubregion === item.name;
          const percentage = Math.round((item.viviendas / maxVal) * 100);

          return (
            <div
              key={item.name}
              onClick={() => onSelectSubregion(isSelected ? 'ALL' : (item.name as SubregionName))}
              className={`group px-3 py-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-center ${
                isSelected
                  ? 'bg-emerald-950/70 border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`font-bold truncate text-xs ${isSelected ? 'text-emerald-300' : 'text-slate-200'}`}>
                    {item.name}
                  </span>
                  {item.colapsadas > 0 && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] bg-red-950 text-red-400 border border-red-800/80 font-mono font-bold">
                      {item.colapsadas} colapso(s)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] text-slate-400">
                    <span className="text-slate-200 font-bold">{item.afectados}</span>/{item.totalMunis} mun.
                  </span>
                  <span className="font-mono font-black text-emerald-400 text-sm w-14 text-right">
                    {item.viviendas.toLocaleString('es-CO')}
                  </span>
                </div>
              </div>

              {/* Progress Bar with Gradient */}
              <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${Math.max(percentage, 2)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    item.colapsadas > 5
                      ? 'bg-gradient-to-r from-amber-500 to-red-600'
                      : 'bg-gradient-to-r from-emerald-500 to-amber-500'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
