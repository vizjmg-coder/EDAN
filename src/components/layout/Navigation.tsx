import React from 'react';
import {
  LayoutDashboard,
  MapPin,
  Home,
  Building,
  TableProperties,
} from 'lucide-react';

export type ViewKey = 'executive' | 'territorial' | 'housing' | 'infrastructure' | 'directory';

interface NavigationProps {
  currentView: ViewKey;
  onViewChange: (view: ViewKey) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ currentView, onViewChange }) => {
  const tabs = [
    { key: 'executive' as ViewKey, label: '1. Vista Ejecutiva (Sala de Situación)', shortLabel: 'Ejecutiva', icon: LayoutDashboard },
    { key: 'territorial' as ViewKey, label: '2. Análisis por Subregión', shortLabel: 'Por Subregión', icon: MapPin },
    { key: 'housing' as ViewKey, label: '3. Afectación de Viviendas', shortLabel: 'Viviendas', icon: Home },
    { key: 'infrastructure' as ViewKey, label: '4. Infraestructura & Servicios', shortLabel: 'Infraestructura', icon: Building },
    { key: 'directory' as ViewKey, label: '5. Matriz Municipal Completa', shortLabel: 'Matriz / Directorio', icon: TableProperties },
  ];

  return (
    <nav className="max-w-[1600px] 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-1 w-full">
      <div className="flex items-center gap-2 p-1.5 bg-slate-900/80 border border-slate-800 rounded-2xl overflow-x-auto shadow-xl backdrop-blur-md">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentView === tab.key;

          return (
            <button
              key={tab.key}
              onClick={() => onViewChange(tab.key)}
              className={`flex-1 min-w-fit px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-800 to-emerald-700 text-white shadow-lg shadow-emerald-950/60 border border-emerald-500/60 scale-[1.01]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-200' : 'text-slate-500'}`} />
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
