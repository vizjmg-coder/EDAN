import React, { useState } from 'react';
import { MunicipioData, MapIndicatorKey } from '../../types/edan';
import { getTopRankedMunicipalities, INDICATOR_OPTIONS } from '../../services/dataService';
import { Trophy, ChevronRight } from 'lucide-react';

interface RankingChartProps {
  municipalities: MunicipioData[];
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const RankingChart: React.FC<RankingChartProps> = ({
  municipalities,
  onSelectMunicipio,
}) => {
  const [metric, setMetric] = useState<MapIndicatorKey>('viviendasTotal');
  const [limit, setLimit] = useState<number>(10);

  const topMunis = getTopRankedMunicipalities(municipalities, metric, limit);
  const maxVal = topMunis.length > 0 ? topMunis[0].value : 1;
  const currentMeta = INDICATOR_OPTIONS.find(o => o.key === metric);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-sm flex flex-col justify-between h-[480px]">
      {/* Header with Metric Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-amber-950/80 text-amber-400 border border-amber-800/80">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wide">
              Municipios Más Afectados
            </h3>
            <p className="text-xs text-slate-400">Ranking territorial por variable</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as MapIndicatorKey)}
            className="bg-slate-800 text-xs font-bold text-amber-300 rounded-xl px-2.5 py-1 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <option value="viviendasTotal">Viviendas Afectadas</option>
            <option value="viviendasColapsadas">Viviendas Colapsadas</option>
            <option value="viviendasRurales">Viviendas Rurales</option>
            <option value="viviendasUrbanas">Viviendas Urbanas</option>
            <option value="educativo">Sedes Educativas</option>
            <option value="infraestructuraTotal">Infraestructura Total</option>
            <option value="viasPuentes">Vías y Puentes</option>
            <option value="serviciosPublicos">Servicios Públicos</option>
            <option value="personasLesionados">Personas Lesionadas</option>
            <option value="priorityScore">Índice Severidad</option>
          </select>

          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="bg-slate-800 text-xs font-bold text-slate-300 rounded-xl px-2 py-1 border border-slate-700"
          >
            <option value={10}>Top 10</option>
            <option value={20}>Top 20</option>
          </select>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto pr-1 py-1.5 space-y-1.5 custom-scrollbar">
        {topMunis.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center h-full">
            No se registran municipios con valores positivos para este indicador.
          </div>
        ) : (
          topMunis.map((item, idx) => {
            const m = item.municipio;
            const percentage = Math.round((item.value / maxVal) * 100);

            return (
              <div
                key={m.id}
                onClick={() => onSelectMunicipio(m)}
                className="group px-3 py-2 rounded-xl bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800/80 hover:border-emerald-500/50 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-lg bg-slate-800 text-slate-300 font-mono font-bold flex items-center justify-center text-[10px] group-hover:bg-emerald-700 group-hover:text-white transition shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-200 group-hover:text-emerald-300 transition truncate">
                      {m.nombre}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase font-medium truncate">
                      • {m.subregion}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-black text-amber-400 text-xs">
                      {item.value.toLocaleString('es-CO')}
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">{currentMeta?.unit}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition" />
                  </div>
                </div>

                {/* Bar */}
                <div className="w-full h-1 bg-slate-800/80 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.max(percentage, 2)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 transition-all duration-500"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
