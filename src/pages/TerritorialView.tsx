import React from 'react';
import {
  MunicipioData,
  DashboardFilters,
  SubregionSummary,
  SubregionName,
} from '../types/edan';
import { PriorityBadge } from '../components/common/PriorityBadge';
import {
  Home,
  GraduationCap,
  Hospital,
  Users,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface TerritorialViewProps {
  municipalities: MunicipioData[];
  subregionSummaries: SubregionSummary[];
  filters: DashboardFilters;
  onFilterChange: (filters: Partial<DashboardFilters>) => void;
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const TerritorialView: React.FC<TerritorialViewProps> = ({
  municipalities,
  subregionSummaries,
  filters,
  onFilterChange,
  onSelectMunicipio,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" />
            2. Análisis por Subregión
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Análisis Descentralizado por las 9 Subregiones de Antioquia
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Selecciona una subregión para profundizar en la situación particular de sus municipios, viviendas e infraestructura.
          </p>
        </div>

        {filters.subregion !== 'ALL' && (
          <div className="flex items-center gap-2 bg-slate-900 border border-emerald-500/50 px-4 py-2 rounded-2xl shadow-lg">
            <span className="text-xs text-slate-400">Subregión Activa:</span>
            <span className="text-sm font-black text-emerald-400">{filters.subregion}</span>
            <button
              onClick={() => onFilterChange({ subregion: 'ALL', municipio: 'ALL' })}
              className="ml-2 text-xs text-slate-400 hover:text-white underline font-semibold"
            >
              Ver Todas (9)
            </button>
          </div>
        )}
      </div>

      {/* Grid of 9 Subregion Dossiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subregionSummaries.map((sub) => {
          const isSelected = filters.subregion === sub.subregion;
          const subMunis = municipalities.filter(m => m.subregion === sub.subregion);
          const topInSub = [...subMunis].sort((a, b) => b.viviendas.total - a.viviendas.total).slice(0, 3);

          return (
            <div
              key={sub.subregion}
              className={`rounded-3xl border p-5 transition-all shadow-xl flex flex-col justify-between ${
                isSelected
                  ? 'bg-gradient-to-b from-emerald-950/80 to-slate-900 border-emerald-500 ring-2 ring-emerald-500/40'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3 pb-3 border-b border-slate-800/80">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Subregión Oficial
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-emerald-400 transition">
                      {sub.subregion}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700 font-mono">
                      {sub.municipiosAfectados}/{sub.municipioCount} mun.
                    </span>
                  </div>
                </div>

                {/* Subregion Quantitative Indicators */}
                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-emerald-400" /> Viviendas:
                    </span>
                    <span className="font-mono font-bold text-emerald-300">
                      {sub.viviendasTotal.toLocaleString('es-CO')}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-blue-400" /> Colegios:
                    </span>
                    <span className="font-mono font-bold text-blue-300">
                      {sub.educativo}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Hospital className="w-3.5 h-3.5 text-red-400" /> Hospitales:
                    </span>
                    <span className="font-mono font-bold text-red-300">
                      {sub.hospitalaria}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-amber-400" /> Lesionados:
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      {sub.personasLesionados}
                    </span>
                  </div>
                </div>

                {/* Top Municipalities in Subregion */}
                <div className="space-y-1.5 mb-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Municipios con Mayor Afectación:
                  </span>
                  {topInSub.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onSelectMunicipio(m)}
                      className="p-2 rounded-xl bg-slate-950/40 hover:bg-slate-800/60 border border-slate-800/60 hover:border-emerald-500/40 transition flex items-center justify-between text-xs cursor-pointer group"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-200 group-hover:text-emerald-300 transition">
                          {m.nombre}
                        </span>
                        <PriorityBadge level={m.priorityLevel} />
                      </div>
                      <span className="font-mono font-bold text-emerald-400 text-[11px]">
                        {m.viviendas.total} viv.
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onFilterChange({ subregion: sub.subregion as SubregionName, municipio: 'ALL' })}
                className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                  isSelected
                    ? 'bg-emerald-700 text-white shadow-lg'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                <span>{isSelected ? 'Subregión Seleccionada' : 'Filtrar esta Subregión'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
