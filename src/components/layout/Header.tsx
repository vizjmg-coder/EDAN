import React, { useState } from 'react';
import { FileDown, Clock, Search, Building, CheckCircle2 } from 'lucide-react';
import { MunicipioData, DashboardFilters, SubregionSummary } from '../../types/edan';
import { exportDashboardToPDF } from '../../services/pdfExportService';

interface HeaderProps {
  filters: DashboardFilters;
  onFilterChange: (filters: Partial<DashboardFilters>) => void;
  municipalities: MunicipioData[];
  filteredMunicipalities: MunicipioData[];
  subregionSummaries: SubregionSummary[];
  onSelectMunicipio: (m: MunicipioData) => void;
  onOpenValidation: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  filters,
  municipalities,
  filteredMunicipalities,
  subregionSummaries,
  onSelectMunicipio,
  onOpenValidation,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const searchResults = searchQuery.trim()
    ? municipalities.filter(m => {
        const q = searchQuery.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const n = m.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const s = m.subregion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return n.includes(q) || s.includes(q);
      }).slice(0, 6)
    : [];

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      await exportDashboardToPDF(
        filteredMunicipalities,
        filters,
        subregionSummaries,
        'Reporte_Ejecutivo_EDAN_Antioquia'
      );
    } catch (e) {
      console.error('Error generating PDF report:', e);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-emerald-900/40 shadow-xl">
      <div className="max-w-[1600px] 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Branding & Title */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-800 to-slate-950 border border-emerald-500/50 flex items-center justify-center shadow-lg shadow-emerald-950/60 p-2">
            <Building className="w-5 h-5 text-emerald-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                GOBERNACIÓN DE ANTIOQUIA
              </span>
              <span className="hidden sm:inline-block text-[11px] font-medium text-slate-400">
                Gestión del Riesgo & Sala de Crisis
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
              EDAN — Evaluación de Daños y Necesidades
            </h1>
          </div>
        </div>

        {/* Action Controls & Metadata */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timestamp Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs shadow-inner">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <div className="text-left">
              <span className="text-[10px] block text-slate-400 leading-none">Corte de Información:</span>
              <span className="font-bold text-slate-200 font-mono text-[11px]">13 AGO 2026 • 11:25 AM</span>
            </div>
          </div>

          {/* Quick Search with Dropdown */}
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar municipio..."
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                className="w-40 sm:w-52 pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Search Dropdown Results */}
            {isSearchOpen && searchResults.length > 0 && (
              <div className="absolute right-0 mt-1 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50 p-1 divide-y divide-slate-800">
                {searchResults.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => {
                      onSelectMunicipio(m);
                      setIsSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="p-2.5 hover:bg-slate-800 rounded-xl cursor-pointer transition flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-100 block">{m.nombre}</span>
                      <span className="text-[10px] text-slate-400 uppercase">{m.subregion}</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      {m.viviendas.total} viv.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Consolidado Validation Trigger */}
          <button
            onClick={onOpenValidation}
            className="px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-300 border border-emerald-700/80 text-xs font-bold shadow-md flex items-center gap-1.5 transition"
            title="Verificar consistencia matemática con la hoja CONSOLIDADO"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Validación</span> CONSOLIDADO
          </button>

          {/* Export Professional Multi-page Vector PDF Button (Enlarged prominent CTA) */}
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className={`px-5 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-xl shadow-emerald-950/80 hover:shadow-emerald-500/30 border border-emerald-400/50 flex items-center gap-2.5 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isExporting ? 'opacity-70 cursor-wait' : ''
            }`}
            title="Exportar Informe Ejecutivo Institucional Oficial en PDF (4 páginas en formato horizontal)"
          >
            <div className="p-1.5 rounded-xl bg-emerald-950/40 border border-emerald-400/30 text-white">
              <FileDown className="w-5 h-5" />
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[10px] uppercase font-bold text-emerald-200 tracking-wider">Reporte Oficial</span>
              <span className="text-xs sm:text-sm font-black tracking-tight">{isExporting ? 'Generando PDF...' : 'Exportar PDF'}</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
