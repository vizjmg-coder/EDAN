import React from 'react';
import { MunicipioData } from '../../types/edan';
import { calculateAggregatedKPIs } from '../../services/dataService';
import {
  GraduationCap,
  Hospital,
  Building,
  Church,
  Cross,
  Route,
  Flame,
  Hotel,
  BookOpen,
  Shield,
  Droplets,
  Trophy,
  Palette,
  Store,
  Compass,
} from 'lucide-react';

interface InfraStructureMatrixProps {
  municipalities: MunicipioData[];
}

export const InfraStructureMatrix: React.FC<InfraStructureMatrixProps> = ({ municipalities }) => {
  const kpis = calculateAggregatedKPIs(municipalities);

  const categories = [
    { label: 'Establecimientos Educativos', value: kpis.educativo, icon: GraduationCap, color: 'text-blue-400', barColor: 'bg-blue-500' },
    { label: 'Escenarios Religiosos / Templos', value: kpis.escenariosReligiosos, icon: Church, color: 'text-amber-400', barColor: 'bg-amber-500' },
    { label: 'Casas de la Cultura', value: kpis.casaDeLaCultura, icon: Palette, color: 'text-purple-400', barColor: 'bg-purple-500' },
    { label: 'Infraestructura Hospitalaria / Salud', value: kpis.infraestructuraHospitalaria, icon: Hospital, color: 'text-red-400', barColor: 'bg-red-500' },
    { label: 'Administración Municipal / Alcaldías', value: kpis.administracionMunicipal, icon: Building, color: 'text-emerald-400', barColor: 'bg-emerald-500' },
    { label: 'Establecimientos Comerciales', value: kpis.establecimientosComerciales, icon: Store, color: 'text-yellow-400', barColor: 'bg-yellow-500' },
    { label: 'Servicios Públicos (Redes/Acueductos)', value: kpis.serviciosPublicos, icon: Droplets, color: 'text-cyan-400', barColor: 'bg-cyan-500' },
    { label: 'Escenarios Deportivos', value: kpis.escenariosDeportivos, icon: Trophy, color: 'text-green-400', barColor: 'bg-green-500' },
    { label: 'Vías y Puentes Afectados', value: kpis.viasPuentes, icon: Route, color: 'text-orange-400', barColor: 'bg-orange-500' },
    { label: 'Cementerios', value: kpis.cementerios, icon: Cross, color: 'text-slate-400', barColor: 'bg-slate-500' },
    { label: 'Estaciones de Policía', value: kpis.estacionesDePolicia, icon: Shield, color: 'text-indigo-400', barColor: 'bg-indigo-500' },
    { label: 'Cuerpos de Bomberos', value: kpis.bomberos, icon: Flame, color: 'text-rose-400', barColor: 'bg-rose-500' },
    { label: 'Bibliotecas', value: kpis.biblioteca, icon: BookOpen, color: 'text-teal-400', barColor: 'bg-teal-500' },
    { label: 'Centros Carcelarios', value: kpis.centrosCarcelarios, icon: Compass, color: 'text-slate-400', barColor: 'bg-slate-500' },
    { label: 'Plazas de Mercado', value: kpis.plazaDeMercado, icon: Store, color: 'text-lime-400', barColor: 'bg-lime-500' },
    { label: 'Hoteles', value: kpis.hoteles, icon: Hotel, color: 'text-pink-400', barColor: 'bg-pink-500' },
  ].sort((a, b) => b.value - a.value);

  const maxVal = Math.max(...categories.map(c => c.value), 1);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
        <div>
          <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <Building className="w-4 h-4 text-emerald-400" />
            Infraestructura Afectada por Categoría (16 Tipos)
          </h3>
          <p className="text-xs text-slate-400">Ordenado de mayor a menor número de afectaciones</p>
        </div>
        <div className="text-right">
          <span className="text-xs font-semibold text-slate-400">Total Infraestructura:</span>
          <span className="ml-2 font-mono text-base font-black text-emerald-400">
            {kpis.infraestructuraTotal.toLocaleString('es-CO')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {categories.map((cat, idx) => {
          const Icon = cat.icon;
          const percentage = Math.round((cat.value / maxVal) * 100);

          return (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className={`p-2 rounded-lg bg-slate-900 border border-slate-800 ${cat.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-semibold text-slate-200 truncate pr-2">{cat.label}</span>
                    <span className="font-mono font-black text-slate-100">{cat.value}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(percentage, 2)}%` }}
                      className={`h-full rounded-full ${cat.barColor}`}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
