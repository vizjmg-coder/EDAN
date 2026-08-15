import React, { useMemo } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import {
  DashboardFilters,
  MunicipioData,
  SubregionName,
  PriorityLevel,
  ZoneFilter,
} from '../../types/edan';
import { SUBREGIONES_LIST } from '../../services/dataService';
import { ViewKey } from './Navigation';

interface FilterBarProps {
  filters: DashboardFilters;
  onFilterChange: (updated: Partial<DashboardFilters>) => void;
  municipalities: MunicipioData[];
  filteredCount: number;
  onResetFilters: () => void;
  currentView?: ViewKey;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onFilterChange,
  municipalities,
  filteredCount,
  onResetFilters,
  currentView = 'executive',
}) => {
  const isTerritorialView = currentView === 'territorial';

  // Cascading Municipalities based on Subregion
  const availableMunicipalities = useMemo(() => {
    if (filters.subregion === 'ALL') {
      return municipalities;
    }
    return municipalities.filter(m => m.subregion === filters.subregion);
  }, [municipalities, filters.subregion]);

  const hasActiveFilters =
    filters.subregion !== 'ALL' ||
    filters.municipio !== 'ALL' ||
    filters.zona !== 'ALL' ||
    filters.rangoPrioridad !== 'ALL' ||
    filters.searchTerm !== '';

  return (
    <div className="max-w-[1600px] 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 py-2 w-full">
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-3.5 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5 pb-2.5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              {isTerritorialView ? 'Filtro por Subregión' : 'Filtros Dinámicos en Cascada'}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {isTerritorialView
                ? `(${filters.subregion === 'ALL' ? '9 de 9 Subregiones activas' : `1 Subregión seleccionada: ${filters.subregion}`})`
                : `(${filteredCount} de 125 municipios activos)`}
            </span>
          </div>

          {(hasActiveFilters || filters.subregion !== 'ALL') && (
            <button
              onClick={onResetFilters}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isTerritorialView ? 'Ver Todas las Subregiones' : 'Restablecer Filtros'}
            </button>
          )}
        </div>

        {/* Filter Controls */}
        {isTerritorialView ? (
          /* Subregion Analysis View: ONLY Subregion Selector is shown */
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[280px]">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Seleccionar Subregión de Antioquia (9 Oficiales)
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => onFilterChange({ subregion: 'ALL' })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                    filters.subregion === 'ALL'
                      ? 'bg-emerald-800 text-white border-emerald-500 shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  Todas las Subregiones (9)
                </button>
                {SUBREGIONES_LIST.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => onFilterChange({ subregion: sub })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      filters.subregion === sub
                        ? 'bg-emerald-800 text-white border-emerald-500 shadow-md'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* General Filter Grid for other views */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* Subregión */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                1. Subregión (9 Oficiales)
              </label>
              <select
                value={filters.subregion}
                onChange={(e) => {
                  onFilterChange({
                    subregion: e.target.value as SubregionName | 'ALL',
                    municipio: 'ALL',
                  });
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="ALL">Todas las Subregiones (Antioquia)</option>
                {SUBREGIONES_LIST.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Municipio */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                2. Municipio {filters.subregion !== 'ALL' && `(${filters.subregion})`}
              </label>
              <select
                value={filters.municipio}
                onChange={(e) => onFilterChange({ municipio: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="ALL">
                  {filters.subregion === 'ALL'
                    ? 'Todos los Municipios (125)'
                    : `Todos en ${filters.subregion} (${availableMunicipalities.length})`}
                </option>
                {availableMunicipalities.map((m) => (
                  <option key={m.id} value={m.nombre}>
                    {m.nombre} ({m.viviendas.total} viv.)
                  </option>
                ))}
              </select>
            </div>

            {/* Zona: Rural vs Urbana */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                3. Zona Territorial
              </label>
              <select
                value={filters.zona}
                onChange={(e) => onFilterChange({ zona: e.target.value as ZoneFilter })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="ALL">Rural y Urbana (Consolidado)</option>
                <option value="RURAL">Solo Zona Rural</option>
                <option value="URBANA">Solo Zona Urbana</option>
              </select>
            </div>

            {/* Nivel de Severidad / Prioridad */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                4. Concentración de Daños
              </label>
              <select
                value={filters.rangoPrioridad}
                onChange={(e) => onFilterChange({ rangoPrioridad: e.target.value as PriorityLevel | 'ALL' })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="ALL">Todos los Niveles</option>
                <option value="ALTA">Alta Concentración de Daños</option>
                <option value="MEDIA">Atención Intermedia</option>
                <option value="BAJA">Baja / Monitoreo</option>
                <option value="SIN_AFECTACION">Sin Afectación Registrada</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
