import React from 'react';
import {
  MunicipioData,
  DashboardFilters,
  MapIndicatorKey,
  SubregionName,
  SubregionSummary,
} from '../types/edan';
import { calculateAggregatedKPIs } from '../services/dataService';
import { KPICard } from '../components/common/KPICard';
import { AntioquiaMap } from '../components/maps/AntioquiaMap';
import { SubregionBarChart } from '../components/charts/SubregionBarChart';
import { RankingChart } from '../components/charts/RankingChart';
import { NeedsCenter } from '../components/territorial/NeedsCenter';
import {
  Home,
  GraduationCap,
  Hospital,
  Users,
} from 'lucide-react';

interface ExecutiveViewProps {
  municipalities: MunicipioData[];
  filteredMunicipalities: MunicipioData[];
  subregionSummaries: SubregionSummary[];
  filters: DashboardFilters;
  onFilterChange: (filters: Partial<DashboardFilters>) => void;
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const ExecutiveView: React.FC<ExecutiveViewProps> = ({
  filteredMunicipalities,
  subregionSummaries,
  filters,
  onFilterChange,
  onSelectMunicipio,
}) => {
  const kpis = calculateAggregatedKPIs(filteredMunicipalities);

  return (
    <div className="space-y-6">
      {/* 1. Main KPI Ribbon (4 Columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Viviendas */}
        <KPICard
          title="Viviendas Afectadas"
          value={kpis.viviendasTotal}
          subtitle="Consolidado departamental"
          icon={Home}
          variant="emerald"
          pills={[
            { label: 'Rural', value: kpis.viviendasRurales, color: 'text-amber-300' },
            { label: 'Urbana', value: kpis.viviendasUrbanas, color: 'text-blue-300' },
            { label: 'Colapsos', value: kpis.totalColapsadas, color: 'text-red-400 font-bold' },
          ]}
        />

        {/* Infraestructura Educativa */}
        <KPICard
          title="Establecimientos Educativos"
          value={kpis.educativo}
          subtitle="Escuelas, colegios y sedes con daños"
          icon={GraduationCap}
          variant="blue"
          pills={[
            { label: 'Oriente', value: 99 },
            { label: 'Suroeste', value: 139 },
            { label: 'Occidente', value: 58 },
          ]}
        />

        {/* Infraestructura Crítica */}
        <KPICard
          title="Infraestructura Crítica"
          value={kpis.infraestructuraHospitalaria + kpis.viasPuentes + kpis.serviciosPublicos}
          subtitle="Salud, vías terciarias y acueductos"
          icon={Hospital}
          variant="amber"
          pills={[
            { label: 'Salud', value: kpis.infraestructuraHospitalaria, color: 'text-red-400' },
            { label: 'Vías/Puentes', value: kpis.viasPuentes, color: 'text-amber-400' },
            { label: 'Servicios', value: kpis.serviciosPublicos, color: 'text-cyan-400' },
          ]}
        />

        {/* Impacto en Población */}
        <KPICard
          title="Impacto en Población"
          value={kpis.personasLesionados + kpis.personasFallecidos}
          subtitle={`${kpis.municipiosAfectados} municipios con afectación`}
          icon={Users}
          variant={kpis.personasFallecidos > 0 ? 'red' : 'purple'}
          pills={[
            { label: 'Lesionados', value: kpis.personasLesionados, color: 'text-amber-400' },
            { label: 'Fallecidos', value: kpis.personasFallecidos, color: 'text-red-400' },
            { label: 'Sin Daño', value: kpis.municipiosSinAfectacion, color: 'text-emerald-400' },
          ]}
        />
      </div>

      {/* 2. Main Map + Subregion Analysis Grid (Matched Heights) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Antioquia Map (7 cols) */}
        <div className="lg:col-span-7 flex flex-col">
          <AntioquiaMap
            municipalities={filteredMunicipalities}
            selectedSubregion={filters.subregion}
            selectedMunicipio={filters.municipio}
            currentIndicator={filters.indicador}
            onIndicatorChange={(ind: MapIndicatorKey) => onFilterChange({ indicador: ind })}
            onSelectMunicipio={onSelectMunicipio}
            onSelectSubregion={(sub: SubregionName) => onFilterChange({ subregion: sub, municipio: 'ALL' })}
          />
        </div>

        {/* Subregion Chart (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          <SubregionBarChart
            data={subregionSummaries}
            selectedSubregion={filters.subregion}
            onSelectSubregion={(sub: SubregionName | 'ALL') => onFilterChange({ subregion: sub, municipio: 'ALL' })}
          />
        </div>
      </div>

      {/* 3. Bottom Grid: Rankings + Needs Center (Matched Heights) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Top 10 Ranking (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          <RankingChart
            municipalities={filteredMunicipalities}
            onSelectMunicipio={onSelectMunicipio}
          />
        </div>

        {/* Needs & Alerts (7 cols) */}
        <div className="lg:col-span-7 flex flex-col">
          <NeedsCenter
            municipalities={filteredMunicipalities}
            onSelectMunicipio={onSelectMunicipio}
          />
        </div>
      </div>
    </div>
  );
};
