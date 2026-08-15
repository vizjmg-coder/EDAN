import React, { useState } from 'react';
import {
  MunicipioData,
  DashboardFilters,
  MapIndicatorKey,
} from '../types/edan';
import { calculateAggregatedKPIs } from '../services/dataService';
import { KPICard } from '../components/common/KPICard';
import { HousingTypeChart } from '../components/charts/HousingTypeChart';
import { AntioquiaMap } from '../components/maps/AntioquiaMap';
import {
  Home,
  Trees,
  Building2,
  Flame,
  MapPin,
  Search,
  AlertTriangle,
} from 'lucide-react';

interface HousingViewProps {
  municipalities: MunicipioData[];
  filteredMunicipalities: MunicipioData[];
  filters: DashboardFilters;
  onFilterChange: (filters: Partial<DashboardFilters>) => void;
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const HousingView: React.FC<HousingViewProps> = ({
  municipalities,
  filteredMunicipalities,
  filters,
  onFilterChange,
  onSelectMunicipio,
}) => {
  const kpis = calculateAggregatedKPIs(filteredMunicipalities);
  const [addressSearch, setAddressSearch] = useState('');

  // Independent housing map indicator (defaults to Total Viviendas Afectadas)
  const [housingIndicator, setHousingIndicator] = useState<MapIndicatorKey>('viviendasTotal');

  // Extract municipalities that have specific address/location notes from VIVIENDAS sheet
  const munisWithLocationData = municipalities.filter(
    m => m.viviendas.detalle && (
      m.viviendas.detalle.ubicacionAveriadas ||
      m.viviendas.detalle.ubicacionColapsadas ||
      m.viviendas.detalle.ubicacionDeterioro ||
      m.viviendas.detalle.actualizaciones
    )
  );

  const filteredLocations = munisWithLocationData.filter(m => {
    if (!addressSearch) return true;
    const q = addressSearch.toLowerCase();
    const det = m.viviendas.detalle;
    return (
      m.nombre.toLowerCase().includes(q) ||
      m.subregion.toLowerCase().includes(q) ||
      (det?.ubicacionAveriadas || '').toLowerCase().includes(q) ||
      (det?.ubicacionColapsadas || '').toLowerCase().includes(q) ||
      (det?.ubicacionDeterioro || '').toLowerCase().includes(q)
    );
  });

  // Top municipalities with housing collapses
  const topCollapseMunis = [...filteredMunicipalities]
    .filter(m => m.viviendas.totalColapsadas > 0)
    .sort((a, b) => b.viviendas.totalColapsadas - a.viviendas.totalColapsadas)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
            <Home className="w-4 h-4" />
            3. Módulo Estratégico de Vivienda
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Afectación Habitacional, Rural vs Urbana y Daño Estructural
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Análisis consolidado de las 3.351 viviendas afectadas reportadas en el departamento de Antioquia.
          </p>
        </div>
      </div>

      {/* 1. Housing KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Viviendas Afectadas"
          value={kpis.viviendasTotal}
          subtitle="Consolidado Departamental"
          icon={Home}
          variant="emerald"
          pills={[
            { label: 'Afectadas', value: kpis.totalAfectadas },
            { label: 'Parcial', value: kpis.totalParcial },
            { label: 'Colapso', value: kpis.totalColapsadas, color: 'text-red-400 font-bold' },
          ]}
        />

        <KPICard
          title="Viviendas Rurales"
          value={kpis.viviendasRurales}
          subtitle={`${kpis.viviendasTotal > 0 ? Math.round((kpis.viviendasRurales / kpis.viviendasTotal) * 100) : 0}% en veredas y corregimientos`}
          icon={Trees}
          variant="amber"
          pills={[
            { label: 'Afectadas', value: kpis.ruralAfectadas },
            { label: 'Parcial', value: kpis.ruralParcial },
            { label: 'Colapsadas', value: kpis.ruralColapsadas, color: 'text-red-400' },
          ]}
        />

        <KPICard
          title="Viviendas Urbanas"
          value={kpis.viviendasUrbanas}
          subtitle={`${kpis.viviendasTotal > 0 ? Math.round((kpis.viviendasUrbanas / kpis.viviendasTotal) * 100) : 0}% en cascos urbanos`}
          icon={Building2}
          variant="blue"
          pills={[
            { label: 'Afectadas', value: kpis.urbanaAfectadas },
            { label: 'Parcial', value: kpis.urbanaParcial },
            { label: 'Colapsadas', value: kpis.urbanaColapsadas, color: 'text-red-400' },
          ]}
        />

        <KPICard
          title="Colapsos Totales"
          value={kpis.totalColapsadas}
          subtitle="Pérdida habitacional completa"
          icon={Flame}
          variant="red"
          pills={[
            { label: 'Rural', value: kpis.ruralColapsadas },
            { label: 'Urbana', value: kpis.urbanaColapsadas },
          ]}
        />
      </div>

      {/* 2. Independent Housing Map + Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dedicated Housing Map (7 cols) */}
        <div className="lg:col-span-7 flex flex-col">
          <AntioquiaMap
            municipalities={filteredMunicipalities}
            selectedSubregion={filters.subregion}
            selectedMunicipio={filters.municipio}
            currentIndicator={housingIndicator}
            onIndicatorChange={(ind: MapIndicatorKey) => setHousingIndicator(ind)}
            onSelectMunicipio={onSelectMunicipio}
          />
        </div>

        {/* Housing Breakdown and Top Collapses (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <HousingTypeChart municipalities={filteredMunicipalities} />

          {/* Top Collapse Municipalities Box */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 shadow-xl flex flex-col justify-between flex-1">
            <h4 className="font-bold text-xs text-red-400 uppercase tracking-wide flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              Municipios con Mayor Concentración de Colapsos
            </h4>
            <div className="space-y-1.5">
              {topCollapseMunis.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMunicipio(m)}
                  className="px-3 py-2 rounded-xl bg-slate-950/60 hover:bg-slate-800/60 border border-red-900/40 hover:border-red-600/60 transition flex items-center justify-between text-xs cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200 group-hover:text-red-300 transition">
                      {m.nombre}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">
                      • {m.subregion}
                    </span>
                  </div>
                  <span className="font-mono font-black text-red-400 text-xs px-2 py-0.5 rounded bg-red-950/80 border border-red-800">
                    {m.viviendas.totalColapsadas} colapso(s)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Detailed Field Locations from VIVIENDAS Sheet */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="font-bold text-lg text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-400" />
              Direcciones y Veredas Georreferenciadas (Hoja VIVIENDAS)
            </h3>
            <p className="text-xs text-slate-400">
              Registros específicos de direcciones urbanas y veredas reportadas en el levantamiento técnico de vivienda.
            </p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar barrio, calle o vereda..."
              value={addressSearch}
              onChange={(e) => setAddressSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLocations.map((m) => {
            const det = m.viviendas.detalle;
            if (!det) return null;

            return (
              <div
                key={m.id}
                onClick={() => onSelectMunicipio(m)}
                className="p-4 rounded-2xl bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800 hover:border-emerald-500/60 transition cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-sm text-slate-100 group-hover:text-emerald-400 transition">
                      {m.nombre}
                    </h4>
                    <span className="text-[10px] uppercase font-bold text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      {m.subregion}
                    </span>
                  </div>

                  <div className="flex gap-2 mb-2.5 text-xs font-mono">
                    {det.averiadas > 0 && (
                      <span className="text-amber-400 font-bold">{det.averiadas} averiadas</span>
                    )}
                    {det.colapsadas > 0 && (
                      <span className="text-red-400 font-bold">{det.colapsadas} colapsadas</span>
                    )}
                    {det.deterioroEstructural > 0 && (
                      <span className="text-orange-400 font-bold">{det.deterioroEstructural} deterioro</span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                    {det.ubicacionAveriadas && (
                      <p className="line-clamp-3">
                        <strong className="text-slate-400">Averiadas:</strong> {det.ubicacionAveriadas}
                      </p>
                    )}
                    {det.ubicacionColapsadas && (
                      <p className="line-clamp-3 text-red-300">
                        <strong className="text-red-400">Colapsadas:</strong> {det.ubicacionColapsadas}
                      </p>
                    )}
                    {det.ubicacionDeterioro && (
                      <p className="line-clamp-3 text-orange-300">
                        <strong className="text-orange-400">Deterioro:</strong> {det.ubicacionDeterioro}
                      </p>
                    )}
                  </div>
                </div>

                <span className="mt-3 text-[11px] text-emerald-400 group-hover:underline font-semibold block text-right">
                  Ver Ficha Municipal →
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
