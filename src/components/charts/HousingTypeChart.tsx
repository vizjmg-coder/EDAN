import React from 'react';
import { MunicipioData } from '../../types/edan';
import { calculateAggregatedKPIs } from '../../services/dataService';
import { Home, Trees, Building2, Flame, AlertCircle } from 'lucide-react';

interface HousingTypeChartProps {
  municipalities: MunicipioData[];
}

export const HousingTypeChart: React.FC<HousingTypeChartProps> = ({ municipalities }) => {
  const kpis = calculateAggregatedKPIs(municipalities);

  const ruralPercent = kpis.viviendasTotal > 0 ? Math.round((kpis.viviendasRurales / kpis.viviendasTotal) * 100) : 0;
  const urbanPercent = kpis.viviendasTotal > 0 ? 100 - ruralPercent : 0;

  return (
    <div className="space-y-4">
      {/* Cards Rural vs Urbana */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Rural Card */}
        <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 border border-amber-800/40 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-amber-900/40 border border-amber-700/50 text-amber-300">
                <Trees className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-100 uppercase">Sector Rural</h4>
                <p className="text-xs text-amber-400 font-medium">{ruralPercent}% del total departamental</p>
              </div>
            </div>
            <span className="font-mono text-2xl font-black text-amber-400">
              {kpis.viviendasRurales.toLocaleString('es-CO')}
            </span>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Afectadas con daños:</span>
              <span className="font-bold text-slate-200">{kpis.ruralAfectadas.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Afectación parcial:</span>
              <span className="font-bold text-amber-300">{kpis.ruralParcial.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Colapsadas totalmente:</span>
              <span className="font-bold text-red-400">{kpis.ruralColapsadas.toLocaleString('es-CO')}</span>
            </div>
          </div>
        </div>

        {/* Urbana Card */}
        <div className="rounded-2xl p-4 bg-gradient-to-br from-blue-950/40 via-slate-900 to-slate-950 border border-blue-800/40 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-blue-900/40 border border-blue-700/50 text-blue-300">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-100 uppercase">Sector Urbano</h4>
                <p className="text-xs text-blue-400 font-medium">{urbanPercent}% del total departamental</p>
              </div>
            </div>
            <span className="font-mono text-2xl font-black text-blue-400">
              {kpis.viviendasUrbanas.toLocaleString('es-CO')}
            </span>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Afectadas con daños:</span>
              <span className="font-bold text-slate-200">{kpis.urbanaAfectadas.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Afectación parcial:</span>
              <span className="font-bold text-blue-300">{kpis.urbanaParcial.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Colapsadas totalmente:</span>
              <span className="font-bold text-red-400">{kpis.urbanaColapsadas.toLocaleString('es-CO')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Typology Breakdown Bars */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <h4 className="font-bold text-sm text-slate-100 uppercase tracking-wide mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          Tipología de Daño en Viviendas
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Afectadas */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Afectadas Generales</span>
              <span className="font-bold text-amber-400 font-mono">
                {kpis.totalAfectadas.toLocaleString('es-CO')}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${kpis.viviendasTotal > 0 ? (kpis.totalAfectadas / kpis.viviendasTotal) * 100 : 0}%` }}
                className="h-full bg-amber-500 rounded-full"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Rural: {kpis.ruralAfectadas} | Urbana: {kpis.urbanaAfectadas}</p>
          </div>

          {/* Parciales */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Daño Estructural Parcial</span>
              <span className="font-bold text-orange-400 font-mono">
                {kpis.totalParcial.toLocaleString('es-CO')}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${kpis.viviendasTotal > 0 ? (kpis.totalParcial / kpis.viviendasTotal) * 100 : 0}%` }}
                className="h-full bg-orange-500 rounded-full"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Rural: {kpis.ruralParcial} | Urbana: {kpis.urbanaParcial}</p>
          </div>

          {/* Colapsadas */}
          <div className="p-3 rounded-xl bg-red-950/30 border border-red-900/50">
            <div className="flex justify-between text-xs text-red-300 mb-1">
              <span className="font-bold">Colapsadas (Crítico)</span>
              <span className="font-bold text-red-400 font-mono">
                {kpis.totalColapsadas.toLocaleString('es-CO')}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${kpis.viviendasTotal > 0 ? Math.min((kpis.totalColapsadas / 30) * 100, 100) : 0}%` }}
                className="h-full bg-red-500 rounded-full"
              />
            </div>
            <p className="text-[10px] text-red-400/80 mt-1">Rural: {kpis.ruralColapsadas} | Urbana: {kpis.urbanaColapsadas}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
