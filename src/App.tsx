import React, { useState, useMemo } from 'react';
import {
  getAllMunicipalities,
  getSubregionSummaries,
  filterMunicipalities,
} from './services/dataService';
import {
  MunicipioData,
  DashboardFilters,
} from './types/edan';
import { Header } from './components/layout/Header';
import { Navigation, ViewKey } from './components/layout/Navigation';
import { FilterBar } from './components/layout/FilterBar';
import { ExecutiveView } from './pages/ExecutiveView';
import { TerritorialView } from './pages/TerritorialView';
import { HousingView } from './pages/HousingView';
import { InfrastructureView } from './pages/InfrastructureView';
import { DirectoryView } from './pages/DirectoryView';
import { MunicipalDetailModal } from './components/territorial/MunicipalDetailModal';
import { ValidationModal } from './components/territorial/ValidationModal';
import { Building } from 'lucide-react';

export const App: React.FC = () => {
  const allMunicipalities = useMemo(() => getAllMunicipalities(), []);

  const [currentView, setCurrentView] = useState<ViewKey>('executive');
  const [selectedMunicipio, setSelectedMunicipio] = useState<MunicipioData | null>(null);
  const [isValidationOpen, setIsValidationOpen] = useState<boolean>(false);

  // Starts with 'afectacionGeneral' by default
  const [filters, setFilters] = useState<DashboardFilters>({
    subregion: 'ALL',
    municipio: 'ALL',
    indicador: 'afectacionGeneral',
    zona: 'ALL',
    rangoPrioridad: 'ALL',
    searchTerm: '',
  });

  const handleFilterChange = (updated: Partial<DashboardFilters>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
  };

  const handleResetFilters = () => {
    setFilters({
      subregion: 'ALL',
      municipio: 'ALL',
      indicador: 'afectacionGeneral',
      zona: 'ALL',
      rangoPrioridad: 'ALL',
      searchTerm: '',
    });
  };

  // Filtered dataset for charts, maps, PDFs and KPIs
  const filteredMunicipalities = useMemo(() => {
    return filterMunicipalities(filters);
  }, [filters]);

  const subregionSummaries = useMemo(() => {
    return getSubregionSummaries(filteredMunicipalities);
  }, [filteredMunicipalities]);

  return (
    <div id="dashboard-root-content" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* 1. Header with dynamic PDF export */}
      <Header
        filters={filters}
        onFilterChange={handleFilterChange}
        municipalities={allMunicipalities}
        filteredMunicipalities={filteredMunicipalities}
        subregionSummaries={subregionSummaries}
        onSelectMunicipio={(m) => setSelectedMunicipio(m)}
        onOpenValidation={() => setIsValidationOpen(true)}
      />

      {/* 2. Navigation Tabs */}
      <Navigation
        currentView={currentView}
        onViewChange={(view) => setCurrentView(view)}
      />

      {/* 3. Global Filters Bar */}
      <FilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        municipalities={allMunicipalities}
        filteredCount={filteredMunicipalities.length}
        onResetFilters={handleResetFilters}
        currentView={currentView}
      />

      {/* 4. Main View Body (Widescreen balanced container) */}
      <main className="flex-1 max-w-[1600px] 2xl:max-w-[1760px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {currentView === 'executive' && (
          <ExecutiveView
            municipalities={allMunicipalities}
            filteredMunicipalities={filteredMunicipalities}
            subregionSummaries={subregionSummaries}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelectMunicipio={(m) => setSelectedMunicipio(m)}
          />
        )}

        {currentView === 'territorial' && (
          <TerritorialView
            municipalities={allMunicipalities}
            subregionSummaries={subregionSummaries}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelectMunicipio={(m) => setSelectedMunicipio(m)}
          />
        )}

        {currentView === 'housing' && (
          <HousingView
            municipalities={allMunicipalities}
            filteredMunicipalities={filteredMunicipalities}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelectMunicipio={(m) => setSelectedMunicipio(m)}
          />
        )}

        {currentView === 'infrastructure' && (
          <InfrastructureView
            municipalities={allMunicipalities}
            filteredMunicipalities={filteredMunicipalities}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelectMunicipio={(m) => setSelectedMunicipio(m)}
          />
        )}

        {currentView === 'directory' && (
          <DirectoryView
            municipalities={allMunicipalities}
            onSelectMunicipio={(m) => setSelectedMunicipio(m)}
          />
        )}
      </main>

      {/* 5. Footer */}
      <footer className="mt-12 bg-slate-950 border-t border-slate-900 py-6 text-slate-500 text-xs">
        <div className="max-w-[1600px] 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Building className="w-4 h-4 text-emerald-500" />
            <span className="font-bold text-slate-300">Gobernación de Antioquia</span>
            <span>—</span>
            <span>Evaluación de Daños y Análisis de Necesidades (EDAN)</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>Corte Oficial: 13 AGO 2026 11:25 AM</span>
            <span className="text-slate-700">•</span>
            <span>125 Municipios • 9 Subregiones</span>
            <span className="text-slate-700">•</span>
            <button
              onClick={() => setIsValidationOpen(true)}
              className="text-emerald-400 hover:underline font-semibold"
            >
              Auditoría Matemática
            </button>
          </div>
        </div>
      </footer>

      {/* 6. Modals */}
      {selectedMunicipio && (
        <MunicipalDetailModal
          municipio={selectedMunicipio}
          onClose={() => setSelectedMunicipio(null)}
        />
      )}

      {isValidationOpen && (
        <ValidationModal
          isOpen={isValidationOpen}
          onClose={() => setIsValidationOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
