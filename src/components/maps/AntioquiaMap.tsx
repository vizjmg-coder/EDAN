import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import geoDataRaw from '../../data/antioquiaGeo.json';
import { MunicipioData, MapIndicatorKey, SubregionName, SubregionMeta } from '../../types/edan';
import { getIndicatorValue, INDICATOR_OPTIONS, getSubregionsMeta } from '../../services/dataService';
import { Layers, Crosshair, Sparkles } from 'lucide-react';

interface AntioquiaMapProps {
  municipalities: MunicipioData[];
  selectedSubregion: SubregionName | 'ALL';
  selectedMunicipio: string | 'ALL';
  currentIndicator: MapIndicatorKey;
  onIndicatorChange: (key: MapIndicatorKey) => void;
  onSelectMunicipio: (m: MunicipioData) => void;
  onSelectSubregion?: (sub: SubregionName) => void;
}

export const AntioquiaMap: React.FC<AntioquiaMapProps> = ({
  municipalities,
  selectedSubregion,
  selectedMunicipio,
  currentIndicator,
  onIndicatorChange,
  onSelectMunicipio,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geojsonLayerRef = useRef<L.GeoJSON | null>(null);
  const hoveredLayerRef = useRef<L.Layer | null>(null);
  const [showSubregionsLayer, setShowSubregionsLayer] = useState(true);

  // Single floating tooltip state to prevent multiple popup clutter
  const [hoveredData, setHoveredData] = useState<{
    muni: MunicipioData | null;
    name: string;
    subregion: string;
    val: number;
    x: number;
    y: number;
  } | null>(null);

  const subregionsMeta = useMemo<SubregionMeta[]>(() => getSubregionsMeta(), []);

  // Map of canonical name to MunicipioData
  const dataMap = useMemo(() => {
    const map = new Map<string, MunicipioData>();
    municipalities.forEach(m => {
      map.set(m.id, m);
    });
    return map;
  }, [municipalities]);

  // Find max value for color scale
  const metricValues = useMemo(() => {
    return municipalities.map(m => getIndicatorValue(m, currentIndicator)).filter(v => v > 0);
  }, [municipalities, currentIndicator]);

  const maxMetric = useMemo(() => {
    if (metricValues.length === 0) return 1;
    return Math.max(...metricValues, 1);
  }, [metricValues]);

  // Color ramp function: 0 / No damage is LIGHT GRAY (#cbd5e1 / #94a3b8)
  const getColor = (value: number, hasDamage: boolean, hasRecord: boolean) => {
    if (!hasRecord) return '#1e293b'; // slate 800 - sin reporte
    if (value === 0 && !hasDamage) return '#94a3b8'; // GRIS CLARO - sin afectación (0)
    if (value === 0 && hasDamage) return '#64748b'; // gris intermedio con otra afectación

    const ratio = Math.min(value / maxMetric, 1);
    if (ratio > 0.65) return '#991b1b'; // Rojo crítico
    if (ratio > 0.35) return '#dc2626'; // Rojo alto
    if (ratio > 0.15) return '#ea580c'; // Naranja
    if (ratio > 0.05) return '#f59e0b'; // Ámbar
    return '#facc15'; // Amarillo bajo
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 6.5,
      maxZoom: 14,
    });

    // Dark sleek CartoDB basemap
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    mapInstanceRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update GeoJSON Layer & Zoom Handling
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (geojsonLayerRef.current) {
      geojsonLayerRef.current.remove();
      geojsonLayerRef.current = null;
    }
    hoveredLayerRef.current = null;
    setHoveredData(null);

    let targetMuniLayer: L.Layer | null = null;
    const subregionLayers: L.Layer[] = [];

    const geoLayer = L.geoJSON(geoDataRaw as any, {
      style: (feature: any) => {
        const canonName = feature.properties.canonName;
        const m = dataMap.get(canonName);
        const sub = feature.properties.subregion;
        const val = m ? getIndicatorValue(m, currentIndicator) : 0;
        const hasDam = m ? m.hasAfectacion : false;

        const isSubSelected = selectedSubregion !== 'ALL' && sub === selectedSubregion;
        const isMuniSelected = selectedMunicipio !== 'ALL' && (m?.nombre === selectedMunicipio || m?.id === selectedMunicipio);

        const fillColor = getColor(val, hasDam, !!m);

        let strokeColor = '#334155';
        let weight = 1;
        let fillOpacity = 0.88;

        if (isMuniSelected) {
          strokeColor = '#38bdf8'; // Sky blue active
          weight = 3;
          fillOpacity = 1;
        } else if (isSubSelected) {
          strokeColor = '#cbd5e1'; // Clean subtle white-slate border for subregion
          weight = 1.2;
          fillOpacity = 0.95;
        } else if (selectedSubregion !== 'ALL' && !isSubSelected) {
          fillOpacity = 0.18;
          strokeColor = '#0f172a';
          weight = 0.5;
        }

        return {
          fillColor,
          weight,
          opacity: 1,
          color: strokeColor,
          fillOpacity,
        };
      },
      onEachFeature: (feature: any, layer: L.Layer) => {
        const canonName = feature.properties.canonName;
        const m = dataMap.get(canonName);
        const sub = feature.properties.subregion || 'ANTIOQUIA';
        const name = feature.properties.nombre || canonName;

        const isSubSelected = selectedSubregion !== 'ALL' && sub === selectedSubregion;
        const isMuniSelected = selectedMunicipio !== 'ALL' && (m?.nombre === selectedMunicipio || m?.id === selectedMunicipio);

        // 1. Permanent readable label when subregion or municipality is filtered
        if (isSubSelected || isMuniSelected) {
          (layer as any).bindTooltip(name, {
            permanent: true,
            direction: 'center',
            className: 'custom-muni-label',
          });
        }

        if (isMuniSelected) {
          targetMuniLayer = layer;
        }

        if (isSubSelected) {
          subregionLayers.push(layer);
        }

        layer.on({
          mouseover: (e) => {
            const target = e.target;

            // Cleanly reset any previously hovered layer to prevent sticky highlights
            if (hoveredLayerRef.current && hoveredLayerRef.current !== target) {
              geoLayer.resetStyle(hoveredLayerRef.current);
            }
            hoveredLayerRef.current = target;

            target.setStyle({
              weight: 3,
              color: '#38bdf8',
              fillOpacity: 1,
            });
            target.bringToFront();

            const containerRect = mapContainerRef.current?.getBoundingClientRect();
            if (containerRect) {
              const val = m ? getIndicatorValue(m, currentIndicator) : 0;
              setHoveredData({
                muni: m || null,
                name,
                subregion: sub,
                val,
                x: e.originalEvent.clientX - containerRect.left,
                y: e.originalEvent.clientY - containerRect.top,
              });
            }
          },
          mousemove: (e) => {
            const containerRect = mapContainerRef.current?.getBoundingClientRect();
            if (containerRect) {
              setHoveredData((prev) => {
                if (!prev) return null;
                return {
                  ...prev,
                  x: e.originalEvent.clientX - containerRect.left,
                  y: e.originalEvent.clientY - containerRect.top,
                };
              });
            }
          },
          mouseout: (e) => {
            geoLayer.resetStyle(e.target);
            if (hoveredLayerRef.current === e.target) {
              hoveredLayerRef.current = null;
            }
            setHoveredData(null);
          },
          click: () => {
            if (hoveredLayerRef.current) {
              geoLayer.resetStyle(hoveredLayerRef.current);
              hoveredLayerRef.current = null;
            }
            setHoveredData(null);
            if (m) {
              onSelectMunicipio(m);
            }
          },
        });
      },
    }).addTo(map);

    geojsonLayerRef.current = geoLayer;

    // Smart Zoom based on filters
    if (selectedMunicipio !== 'ALL' && targetMuniLayer) {
      // Zoom into selected municipality
      const b = (targetMuniLayer as any).getBounds();
      map.fitBounds(b, { padding: [50, 50], maxZoom: 11, animate: true });
    } else if (selectedSubregion !== 'ALL') {
      // Zoom into selected subregion
      const subMeta = subregionsMeta.find(s => s.name === selectedSubregion);
      if (subMeta) {
        const [minX, minY, maxX, maxY] = subMeta.bbox;
        map.fitBounds([
          [minY, minX],
          [maxY, maxX],
        ], { padding: [25, 25], maxZoom: 10, animate: true });
      }
    } else {
      // Fit entire Antioquia department
      map.fitBounds(geoLayer.getBounds(), { padding: [15, 15], animate: true });
    }
  }, [dataMap, currentIndicator, selectedSubregion, selectedMunicipio, maxMetric, onSelectMunicipio, subregionsMeta]);

  // Center / Reset Map Zoom Button
  const handleCenterMap = () => {
    const map = mapInstanceRef.current;
    const geoLayer = geojsonLayerRef.current;
    if (!map || !geoLayer) return;
    map.fitBounds(geoLayer.getBounds(), { padding: [15, 15], animate: true });
  };

  const activeIndicatorMeta = INDICATOR_OPTIONS.find(o => o.key === currentIndicator);

  return (
    <div className="relative w-full h-[580px] rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl flex flex-col">
      {/* Top Map Control Bar */}
      <div className="absolute top-3.5 left-3.5 right-14 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Metric Selector Floating Pill */}
        <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-1.5 shadow-2xl flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 pl-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Indicador Mapa:
          </span>
          <select
            value={currentIndicator}
            onChange={(e) => onIndicatorChange(e.target.value as MapIndicatorKey)}
            className="bg-slate-800 text-xs font-bold text-emerald-300 rounded-xl px-3 py-1.5 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <optgroup label="General">
              <option value="afectacionGeneral">🌐 Afectación General por Subregión</option>
            </optgroup>
            <optgroup label="Viviendas">
              <option value="viviendasTotal">🏠 Total Viviendas Afectadas</option>
              <option value="viviendasColapsadas">💥 Viviendas Colapsadas</option>
              <option value="viviendasRurales">🌾 Viviendas Rurales</option>
              <option value="viviendasUrbanas">🏢 Viviendas Urbanas</option>
              <option value="viviendasParciales">⚠️ Afectación Parcial</option>
            </optgroup>
            <optgroup label="Infraestructura y Servicios">
              <option value="infraestructuraTotal">🏗️ Total Infraestructura</option>
              <option value="educativo">🎓 Sedes Educativas</option>
              <option value="hospitalaria">🏥 Salud / Hospitalaria</option>
              <option value="viasPuentes">🌉 Vías y Puentes</option>
              <option value="serviciosPublicos">💧 Servicios Públicos</option>
              <option value="religioso">⛪ Templos Religiosos</option>
              <option value="casaCultura">🎭 Casas de la Cultura</option>
              <option value="adminMunicipal">🏛️ Edificios Alcaldía</option>
              <option value="policiaBomberos">🚨 Seguridad (Policía/Bomberos)</option>
            </optgroup>
            <optgroup label="Población y Riesgo">
              <option value="personasLesionados">🩹 Personas Lesionadas</option>
              <option value="personasFallecidos">🕯️ Personas Fallecidas</option>
              <option value="priorityScore">📊 Índice de Severidad</option>
            </optgroup>
          </select>
        </div>

        {/* Quick Tools */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setShowSubregionsLayer(!showSubregionsLayer)}
            title="Subregiones"
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-md border shadow-lg flex items-center gap-1.5 transition-all ${
              showSubregionsLayer
                ? 'bg-emerald-900/90 border-emerald-600 text-emerald-200'
                : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {selectedSubregion === 'ALL' ? '9 Subregiones' : selectedSubregion}
          </button>

          {/* Centrar Mapa Button */}
          <button
            onClick={handleCenterMap}
            title="Centrar Mapa de Antioquia"
            className="px-3 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-emerald-300 border border-slate-700 backdrop-blur-md shadow-lg font-bold text-xs flex items-center gap-1.5 transition-all"
          >
            <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
            <span>Centrar Mapa</span>
          </button>
        </div>
      </div>

      {/* Leaflet Map DOM Element */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Single Dynamic Floating Tooltip (Eliminates Popup Stacking) */}
      {hoveredData && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(hoveredData.x + 12, (mapContainerRef.current?.clientWidth || 600) - 240),
            top: Math.max(hoveredData.y - 120, 20),
            pointerEvents: 'none',
            zIndex: 1000,
          }}
          className="p-3 min-w-[220px] max-w-[260px] text-xs font-sans bg-slate-900/95 text-slate-100 border border-slate-700 rounded-2xl shadow-2xl backdrop-blur-md transition-all duration-75"
        >
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-1.5">
            <div>
              <h4 className="font-bold text-sm text-emerald-400 leading-none">{hoveredData.name}</h4>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide font-medium">{hoveredData.subregion}</span>
            </div>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              hoveredData.muni?.priorityLevel === 'ALTA' ? 'bg-red-950 text-red-300 border border-red-800' :
              hoveredData.muni?.priorityLevel === 'MEDIA' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
              hoveredData.muni?.hasAfectacion ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
              'bg-slate-700 text-slate-300'
            }`}>
              {hoveredData.muni?.priorityLevel === 'ALTA' ? 'CRÍTICO' : hoveredData.muni?.hasAfectacion ? 'AFECTADO' : 'SIN AFECTACIÓN'}
            </span>
          </div>
          
          <div className="space-y-1 my-1">
            <div className="flex justify-between items-center py-1 px-1.5 rounded-lg bg-slate-800/80 border border-slate-700/50">
              <span className="text-slate-300 font-medium truncate pr-1">{activeIndicatorMeta?.label}:</span>
              <span className="font-black text-amber-400 font-mono shrink-0">{hoveredData.val.toLocaleString('es-CO')} {activeIndicatorMeta?.unit}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px] pt-0.5">
              <span>Viviendas Afectadas:</span>
              <span className="font-semibold text-slate-200">{hoveredData.muni?.viviendas.total || 0}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>Viviendas Colapsadas:</span>
              <span className="font-semibold text-red-400">{hoveredData.muni?.viviendas.totalColapsadas || 0}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>Sedes Educativas:</span>
              <span className="font-semibold text-slate-200">{hoveredData.muni?.infraestructura.educativo || 0}</span>
            </div>
          </div>

          <div className="mt-2 pt-1 border-t border-slate-800 text-[10px] text-center text-emerald-400 font-semibold">
            👉 Clic para abrir Ficha Territorial
          </div>
        </div>
      )}

      {/* Bottom Map Legend */}
      <div className="absolute bottom-3.5 left-3.5 z-[400] bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl p-3 shadow-2xl max-w-xs text-[11px]">
        <div className="font-bold text-slate-200 flex items-center justify-between gap-3 mb-1.5">
          <span>{activeIndicatorMeta?.label}</span>
          <span className="text-[10px] text-slate-400 font-mono">Max: {maxMetric} {activeIndicatorMeta?.unit}</span>
        </div>
        <div className="grid grid-cols-5 gap-1 h-2.5 rounded-full overflow-hidden mb-1.5 border border-slate-700/50">
          <div className="bg-[#facc15]" title="Bajo" />
          <div className="bg-[#f59e0b]" title="Medio-Bajo" />
          <div className="bg-[#ea580c]" title="Medio-Alto" />
          <div className="bg-[#dc2626]" title="Alto" />
          <div className="bg-[#991b1b]" title="Crítico" />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>1</span>
          <span>{Math.round(maxMetric * 0.25)}</span>
          <span>{Math.round(maxMetric * 0.5)}</span>
          <span>{Math.round(maxMetric * 0.75)}</span>
          <span>{maxMetric}</span>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#94a3b8] inline-block border border-slate-400"></span>
            0 (Sin afectación)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1e293b] inline-block border border-slate-700"></span>
            Sin reporte
          </span>
        </div>
      </div>
    </div>
  );
};
