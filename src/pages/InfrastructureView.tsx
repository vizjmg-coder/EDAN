import React, { useState } from 'react';
import {
  MunicipioData,
  DashboardFilters,
  MapIndicatorKey,
} from '../types/edan';
import { calculateAggregatedKPIs } from '../services/dataService';
import { KPICard } from '../components/common/KPICard';
import { InfraStructureMatrix } from '../components/charts/InfraStructureMatrix';
import { AntioquiaMap } from '../components/maps/AntioquiaMap';
import {
  Building,
  GraduationCap,
  Hospital,
  Church,
  Route,
  Droplets,
  Shield,
  Palette,
  Store,
  AlertTriangle,
  FileText,
  Search,
} from 'lucide-react';

interface InfrastructureViewProps {
  municipalities: MunicipioData[];
  filteredMunicipalities: MunicipioData[];
  filters: DashboardFilters;
  onFilterChange: (filters: Partial<DashboardFilters>) => void;
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const InfrastructureView: React.FC<InfrastructureViewProps> = ({
  municipalities,
  filteredMunicipalities,
  filters,
  onFilterChange,
  onSelectMunicipio,
}) => {
  const kpis = calculateAggregatedKPIs(filteredMunicipalities);
  const [infraFilter, setInfraFilter] = useState<'ALL' | 'EDUCATIVO' | 'SALUD' | 'SERVICIOS' | 'VIAS'>('ALL');

  // Independent infrastructure map indicator (defaults to Total Infraestructura Comprometida)
  const [infraIndicator, setInfraIndicator] = useState<MapIndicatorKey>('infraestructuraTotal');

  // Filter municipalities with specific infrastructure comments
  const munisWithInfra = filteredMunicipalities.filter(m => {
    if (infraFilter === 'EDUCATIVO') return m.infraestructura.educativo > 0;
    if (infraFilter === 'SALUD') return m.infraestructura.infraestructuraHospitalaria > 0;
    if (infraFilter === 'SERVICIOS') return m.infraestructura.serviciosPublicos > 0;
    if (infraFilter === 'VIAS') return m.infraestructura.viasPuentes > 0;
    return m.infraestructura.total > 0;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
            <Building className="w-4 h-4" />
            4. Módulo de Infraestructura y Servicios
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Evaluación de Edificaciones Públicas, Redes y Vías
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Monitoreo de 16 categorías de infraestructura pública y comunitaria comprometida en Antioquia.
          </p>
        </div>
      </div>

      {/* 1. Infrastructure KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Sedes Educativas"
          value={kpis.educativo}
          subtitle="Escuelas y colegios públicos"
          icon={GraduationCap}
          variant="blue"
          pills={[
            { label: 'Suroeste', value: 139 },
            { label: 'Oriente', value: 99 },
            { label: 'Occidente', value: 58 },
          ]}
        />

        <KPICard
          title="Salud y Hospitales"
          value={kpis.infraestructuraHospitalaria}
          subtitle="Centros asistenciales con afectación"
          icon={Hospital}
          variant="red"
          pills={[
            { label: 'Urgente Cañasgordas', value: 'Fachada', color: 'text-red-400' },
          ]}
        />

        <KPICard
          title="Escenarios Religiosos"
          value={kpis.escenariosReligiosos}
          subtitle="Templos y capillas con fisuras/daño"
          icon={Church}
          variant="amber"
          pills={[
            { label: 'Suroeste', value: 27 },
            { label: 'Oriente', value: 24 },
          ]}
        />

        <KPICard
          title="Servicios y Vías"
          value={kpis.serviciosPublicos + kpis.viasPuentes}
          subtitle="Acueductos, redes y pasos viales"
          icon={Droplets}
          variant="purple"
          pills={[
            { label: 'Serv. Públicos', value: kpis.serviciosPublicos, color: 'text-cyan-400' },
            { label: 'Vías y Puentes', value: kpis.viasPuentes, color: 'text-orange-400' },
          ]}
        />
      </div>

      {/* 2. 16 Infrastructure Matrix Component */}
      <InfraStructureMatrix municipalities={filteredMunicipalities} />

      {/* 3. Dedicated Infrastructure Map + Qualitative Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <AntioquiaMap
            municipalities={filteredMunicipalities}
            selectedSubregion={filters.subregion}
            selectedMunicipio={filters.municipio}
            currentIndicator={infraIndicator}
            onIndicatorChange={(ind: MapIndicatorKey) => setInfraIndicator(ind)}
            onSelectMunicipio={onSelectMunicipio}
          />
        </div>

        {/* Qualitative Field Observations */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-sm flex flex-col justify-between h-[580px]">
          <div>
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                Detalle Técnico de Infraestructura
              </h3>
              <select
                value={infraFilter}
                onChange={(e) => setInfraFilter(e.target.value as any)}
                className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">Todas las Edificaciones</option>
                <option value="EDUCATIVO">Solo Educativo</option>
                <option value="SALUD">Solo Hospitalario</option>
                <option value="SERVICIOS">Solo Serv. Públicos</option>
                <option value="VIAS">Solo Vías y Puentes</option>
              </select>
            </div>

            <div className="space-y-2.5 overflow-y-auto max-h-[480px] pr-1 custom-scrollbar">
              {munisWithInfra.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMunicipio(m)}
                  className="p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800/80 hover:border-emerald-500/50 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-100 group-hover:text-emerald-300">
                      {m.nombre}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">
                      {m.subregion}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-2 text-[11px] font-mono">
                    {m.infraestructura.educativo > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-blue-950 text-blue-300 border border-blue-800">
                        {m.infraestructura.educativo} Educ.
                      </span>
                    )}
                    {m.infraestructura.infraestructuraHospitalaria > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-red-950 text-red-300 border border-red-800">
                        {m.infraestructura.infraestructuraHospitalaria} Salud
                      </span>
                    )}
                    {m.infraestructura.serviciosPublicos > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                        {m.infraestructura.serviciosPublicos} Serv.
                      </span>
                    )}
                    {m.infraestructura.viasPuentes > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-orange-950 text-orange-300 border border-orange-800">
                        {m.infraestructura.viasPuentes} Vías
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                    {m.afectacionesGenerales}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
