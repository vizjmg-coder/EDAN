import React from 'react';
import { MunicipioData } from '../../types/edan';
import { getReportedNeeds } from '../../services/dataService';
import { AlertOctagon, HelpCircle, HardHat, Droplet, PackageCheck, Cross, ChevronRight } from 'lucide-react';
import { PriorityBadge } from '../common/PriorityBadge';

interface NeedsCenterProps {
  municipalities: MunicipioData[];
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const NeedsCenter: React.FC<NeedsCenterProps> = ({
  municipalities,
  onSelectMunicipio,
}) => {
  const needsList = getReportedNeeds(municipalities);

  // Grouping tags based on keywords
  const getNeedTag = (text: string) => {
    const t = text.toLowerCase();
    if (t.includes('ingeniero') || t.includes('estructural') || t.includes('geologo')) {
      return { label: 'Revisión Estructural / Geológica', icon: HardHat, color: 'text-amber-400 bg-amber-950/80 border-amber-800' };
    }
    if (t.includes('carrotanque') || t.includes('agua') || t.includes('desabastecimiento')) {
      return { label: 'Suministro de Agua / Carrotanques', icon: Droplet, color: 'text-cyan-400 bg-cyan-950/80 border-cyan-800' };
    }
    if (t.includes('alimentaria') || t.includes('colchoneta') || t.includes('kit') || t.includes('mercado')) {
      return { label: 'Ayudas Humanitarias / Albergue', icon: PackageCheck, color: 'text-emerald-400 bg-emerald-950/80 border-emerald-800' };
    }
    if (t.includes('bóbeda') || t.includes('cementerio') || t.includes('sanidad')) {
      return { label: 'Riesgo Sanitario / Salubridad', icon: Cross, color: 'text-red-400 bg-red-950/80 border-red-800' };
    }
    return { label: 'Apoyo Técnico General', icon: HelpCircle, color: 'text-purple-400 bg-purple-950/80 border-purple-800' };
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl backdrop-blur-sm flex flex-col justify-between h-[480px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-red-950/80 text-red-400 border border-red-800/80">
            <AlertOctagon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wide">
              Centro de Necesidades Reportadas
            </h3>
            <p className="text-xs text-slate-400">Requerimientos técnicos y solicitudes de apoyo de alcaldías</p>
          </div>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-950/80 text-red-300 border border-red-800/80 font-mono">
          {needsList.length} Municipios Críticos
        </span>
      </div>

      {/* Grid of Needs Cards */}
      <div className="flex-1 overflow-y-auto pr-1 py-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 custom-scrollbar">
        {needsList.map((item, idx) => {
          const tag = getNeedTag(item.necesidades);
          const TagIcon = tag.icon;
          const targetMuni = municipalities.find(m => m.nombre === item.municipio);

          return (
            <div
              key={idx}
              onClick={() => targetMuni && onSelectMunicipio(targetMuni)}
              className="p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800 hover:border-amber-500/60 transition flex flex-col justify-between cursor-pointer group shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-100 group-hover:text-emerald-400 transition truncate">
                      {item.municipio}
                    </h4>
                    <span className="text-[10px] text-slate-400 uppercase font-medium block">
                      {item.subregion}
                    </span>
                  </div>
                  <PriorityBadge level={item.priorityLevel} />
                </div>

                <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border mb-1.5 ${tag.color}`}>
                  <TagIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{tag.label}</span>
                </div>

                <p className="text-[11px] text-slate-300 line-clamp-3 bg-slate-900/80 p-2 rounded-xl border border-slate-800/80 font-normal leading-relaxed">
                  "{item.necesidades}"
                </p>
              </div>

              <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 group-hover:text-slate-200">
                <span>Ver expediente</span>
                <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
