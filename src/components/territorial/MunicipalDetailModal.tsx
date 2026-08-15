import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import geoDataRaw from '../../data/antioquiaGeo.json';
import { MunicipioData } from '../../types/edan';
import { exportMunicipalFichaPDF } from '../../services/pdfExportService';
import { PriorityBadge } from '../common/PriorityBadge';
import {
  X,
  FileDown,
  Building,
  Home,
  Users,
  AlertTriangle,
  FileText,
  HelpCircle,
  Trees,
  Building2,
  GraduationCap,
  Hospital,
  Route,
  Droplets,
  Church,
  Shield,
  Clock,
  Compass,
  MapPin,
  Flame,
  Layers,
  HeartHandshake,
  CheckCircle2,
} from 'lucide-react';

interface MunicipalDetailModalProps {
  municipio: MunicipioData | null;
  onClose: () => void;
}

type TabType = 'resumen' | 'viviendas' | 'infraestructura' | 'necesidades';

export const MunicipalDetailModal: React.FC<MunicipalDetailModalProps> = ({
  municipio,
  onClose,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('resumen');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!municipio || !mapContainerRef.current) return;

    // Clean up previous map instance
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 6,
      maxZoom: 16,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    // Find GeoJSON feature for this municipality
    const feature = (geoDataRaw as any).features.find(
      (f: any) =>
        f.properties.canonName === municipio.id ||
        f.properties.nombre?.toLowerCase() === municipio.nombre.toLowerCase()
    );

    if (feature) {
      const geoLayer = L.geoJSON(feature, {
        style: {
          fillColor:
            municipio.priorityLevel === 'ALTA'
              ? '#dc2626'
              : municipio.priorityLevel === 'MEDIA'
              ? '#f59e0b'
              : municipio.hasAfectacion
              ? '#10b981'
              : '#64748b',
          weight: 2.5,
          color: '#38bdf8',
          fillOpacity: 0.85,
        },
      }).addTo(map);

      map.fitBounds(geoLayer.getBounds(), { padding: [20, 20] });
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 250);

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [municipio, activeTab]);

  if (!municipio) return null;

  const inf = municipio.infraestructura;
  const viv = municipio.viviendas;

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      exportMunicipalFichaPDF(municipio);
    } catch (e) {
      console.error('Error generating municipal PDF:', e);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col my-4 max-h-[92vh]">
        {/* Institutional Top Banner */}
        <div className="bg-emerald-950 border-b border-emerald-800/80 px-6 py-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-bold uppercase tracking-widest text-[11px]">
            <Building className="w-4 h-4 text-emerald-400" />
            <span>Gobernación de Antioquia</span>
            <span className="text-emerald-600">•</span>
            <span className="text-emerald-400">Gestión del Riesgo & Sala de Crisis</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-300/80 font-mono">
            <Clock className="w-3.5 h-3.5" />
            <span>Corte Oficial: 13 AGO 2026 - 11:25 AM</span>
          </div>
        </div>

        {/* Modal Main Header */}
        <div className="p-6 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-lg border border-emerald-800/80">
                SUBREGIÓN {municipio.subregion}
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs text-slate-400 font-medium">Expediente Territorial EDAN</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <span>{municipio.nombre}</span>
              <PriorityBadge level={municipio.priorityLevel} showScore score={municipio.priorityScore} />
            </h2>

            <p className="text-xs text-slate-400 max-w-xl line-clamp-1">
              {municipio.hasAfectacion
                ? `Municipio con afectaciones registradas en viviendas e infraestructura pública.`
                : `Municipio sin daños ni afectaciones críticas reportadas a la fecha de corte.`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-emerald-950/60 hover:shadow-emerald-500/30 border border-emerald-400/50 flex items-center gap-2 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <FileDown className="w-4.5 h-4.5 text-emerald-100" />
              <span>{isExporting ? 'Generando Ficha...' : 'Descargar PDF Oficial'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition"
              title="Cerrar ventana"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation Ribbon */}
        <div className="flex items-center gap-1.5 px-6 pt-3 pb-2 bg-slate-950 border-b border-slate-800 text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('resumen')}
            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'resumen'
                ? 'bg-emerald-800 text-white shadow-md border border-emerald-500/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            1. Resumen & Cartografía
          </button>
          <button
            onClick={() => setActiveTab('viviendas')}
            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'viviendas'
                ? 'bg-emerald-800 text-white shadow-md border border-emerald-500/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            2. Viviendas ({viv.total})
          </button>
          <button
            onClick={() => setActiveTab('infraestructura')}
            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'infraestructura'
                ? 'bg-emerald-800 text-white shadow-md border border-emerald-500/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            3. Infraestructura ({inf.total})
          </button>
          <button
            onClick={() => setActiveTab('necesidades')}
            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'necesidades'
                ? 'bg-emerald-800 text-white shadow-md border border-emerald-500/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            4. Reportes & Necesidades
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-slate-200 custom-scrollbar">
          {/* TAB 1: RESUMEN GENERAL & CARTOGRAFÍA */}
          {activeTab === 'resumen' && (
            <div className="space-y-5">
              {/* Map + KPI Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                {/* Mini Vector Map */}
                <div className="md:col-span-5 h-48 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner relative">
                  <div ref={mapContainerRef} className="w-full h-full" />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-slate-900/90 rounded text-[10px] text-slate-400 font-mono border border-slate-800 pointer-events-none">
                    Límites de {municipio.nombre}
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="md:col-span-7 grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Viviendas Afectadas
                    </span>
                    <span className="text-2xl font-black text-emerald-400 font-mono">
                      {viv.total.toLocaleString('es-CO')}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Rural: {viv.rural.total} | Urbana: {viv.urbana.total}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Colapsos Totales
                    </span>
                    <span className="text-2xl font-black text-red-400 font-mono">
                      {viv.totalColapsadas}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {viv.totalColapsadas > 0 ? 'Pérdida habitacional total' : 'Sin colapsos reportados'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Infraestructura
                    </span>
                    <span className="text-2xl font-black text-blue-400 font-mono">
                      {inf.total}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Sedes educ.: {inf.educativo} | Salud: {inf.infraestructuraHospitalaria}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Personas Afectadas
                    </span>
                    <span className="text-2xl font-black text-amber-400 font-mono">
                      {municipio.personas.total}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Lesionados: {municipio.personas.lesionados} | Fallecidos: {municipio.personas.fallecidos}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Needs & Field Notes Box */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-xs text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    Observaciones de Campo
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-4">
                    {municipio.afectacionesGenerales || 'No se registraron observaciones adicionales de campo.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-800/50 space-y-2">
                  <h4 className="font-bold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Necesidades Prioritarias
                  </h4>
                  <p className="text-xs text-amber-200/90 leading-relaxed line-clamp-4">
                    {municipio.necesidades || 'No hay requerimientos urgentes pendientes de respuesta.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VIVIENDAS DETALLE */}
          {activeTab === 'viviendas' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="font-bold text-xs text-amber-400 uppercase flex items-center gap-1.5">
                      <Trees className="w-4 h-4" /> Zona Rural
                    </span>
                    <span className="font-mono font-bold text-sm text-slate-100">{viv.rural.total} viv.</span>
                  </div>
                  <div className="text-xs space-y-1.5 text-slate-300">
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Afectadas (General):</span>
                      <span className="font-bold">{viv.rural.afectadas}</span>
                    </div>
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Daño Parcial:</span>
                      <span className="font-bold">{viv.rural.parcial}</span>
                    </div>
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Colapso Total:</span>
                      <span className="font-bold text-red-400">{viv.rural.colapsadas}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="font-bold text-xs text-blue-400 uppercase flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" /> Zona Urbana
                    </span>
                    <span className="font-mono font-bold text-sm text-slate-100">{viv.urbana.total} viv.</span>
                  </div>
                  <div className="text-xs space-y-1.5 text-slate-300">
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Afectadas (General):</span>
                      <span className="font-bold">{viv.urbana.afectadas}</span>
                    </div>
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Daño Parcial:</span>
                      <span className="font-bold">{viv.urbana.parcial}</span>
                    </div>
                    <div className="flex justify-between py-1 px-2 rounded bg-slate-900">
                      <span className="text-slate-400">Colapso Total:</span>
                      <span className="font-bold text-red-400">{viv.urbana.colapsadas}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Georeferenced Veredas / Locations from VIVIENDAS Sheet */}
              {(viv.detalle?.ubicacionAveriadas || viv.detalle?.ubicacionColapsadas || viv.detalle?.ubicacionDeterioro) && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-800/40 space-y-2 text-xs">
                  <span className="font-bold text-emerald-300 block">
                    📍 Direcciones Urbanas y Veredas Reportadas en Terreno (Hoja VIVIENDAS):
                  </span>
                  <div className="space-y-1.5 text-slate-300">
                    {viv.detalle.ubicacionAveriadas && (
                      <p className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                        <strong className="text-amber-400">Viviendas Averiadas:</strong> {viv.detalle.ubicacionAveriadas}
                      </p>
                    )}
                    {viv.detalle.ubicacionColapsadas && (
                      <p className="bg-slate-900 p-2.5 rounded-xl border border-red-900/40 text-red-300">
                        <strong className="text-red-400">Viviendas Colapsadas:</strong> {viv.detalle.ubicacionColapsadas}
                      </p>
                    )}
                    {viv.detalle.ubicacionDeterioro && (
                      <p className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 text-orange-300">
                        <strong className="text-orange-400">Deterioro Estructural:</strong> {viv.detalle.ubicacionDeterioro}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INFRAESTRUCTURA & SERVICIOS */}
          {activeTab === 'infraestructura' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-400" />
                    Sedes Educativas
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.educativo}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Hospital className="w-4 h-4 text-red-400" />
                    Salud / Hospital
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.infraestructuraHospitalaria}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Route className="w-4 h-4 text-orange-400" />
                    Vías y Puentes
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.viasPuentes}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4 text-cyan-400" />
                    Serv. Públicos
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.serviciosPublicos}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Church className="w-4 h-4 text-amber-400" />
                    Templos Religiosos
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.escenariosReligiosos}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-emerald-400" />
                    Alcaldía Municipal
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">{inf.administracionMunicipal}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-indigo-400" />
                    Policía / Bomberos
                  </span>
                  <span className="font-bold font-mono text-sm text-slate-100">
                    {inf.estacionesDePolicia + inf.bomberos}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Comercio / Otros</span>
                  <span className="font-bold font-mono text-sm text-slate-100">
                    {inf.establecimientosComerciales + inf.casaDeLaCultura + inf.escenariosDeportivos + inf.cementerios + inf.biblioteca + inf.centrosCarcelarios + inf.plazaDeMercado + inf.hoteles}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REPORTES & NECESIDADES */}
          {activeTab === 'necesidades' && (
            <div className="space-y-4">
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-xs text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  Observaciones y Afectaciones Generales de Campo
                </h4>
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 leading-relaxed whitespace-pre-line font-sans">
                  {municipio.afectacionesGenerales || 'No se registraron observaciones adicionales de campo.'}
                </div>
              </div>

              <div className="bg-amber-950/30 border border-amber-800/60 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4" />
                  Peticiones Formales de Apoyo y Necesidades Reportadas
                </h4>
                <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-800/70 text-xs text-amber-200 leading-relaxed whitespace-pre-line font-medium">
                  {municipio.necesidades || 'No hay requerimientos urgentes pendientes de respuesta para este municipio.'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>Gobernación de Antioquia — Sistema EDAN</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition"
          >
            Cerrar Ficha
          </button>
        </div>
      </div>
    </div>
  );
};
