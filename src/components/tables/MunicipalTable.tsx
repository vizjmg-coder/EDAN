import React, { useState, useMemo } from 'react';
import { MunicipioData } from '../../types/edan';
import { PriorityBadge } from '../common/PriorityBadge';
import {
  Search,
  ArrowUpDown,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  Home,
  GraduationCap,
  Hospital,
  Route,
  Droplets,
} from 'lucide-react';

interface MunicipalTableProps {
  municipalities: MunicipioData[];
  onSelectMunicipio: (m: MunicipioData) => void;
}

type SortField =
  | 'nombre'
  | 'subregion'
  | 'priorityScore'
  | 'viviendasTotal'
  | 'viviendasColapsadas'
  | 'educativo'
  | 'infraestructuraHospitalaria'
  | 'viasPuentes'
  | 'serviciosPublicos'
  | 'personasTotal';

export const MunicipalTable: React.FC<MunicipalTableProps> = ({
  municipalities,
  onSelectMunicipio,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [subregionFilter, setSubregionFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [sortField, setSortField] = useState<SortField>('priorityScore');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const filteredData = useMemo(() => {
    return municipalities.filter(m => {
      if (subregionFilter !== 'ALL' && m.subregion !== subregionFilter) return false;
      if (priorityFilter !== 'ALL' && m.priorityLevel !== priorityFilter) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const nNorm = m.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const sNorm = m.subregion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const oNorm = m.afectacionesGenerales.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!nNorm.includes(term) && !sNorm.includes(term) && !oNorm.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }, [municipalities, subregionFilter, priorityFilter, searchTerm]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      let valA: any;
      let valB: any;

      switch (sortField) {
        case 'nombre':
          valA = a.nombre;
          valB = b.nombre;
          break;
        case 'subregion':
          valA = a.subregion;
          valB = b.subregion;
          break;
        case 'priorityScore':
          valA = a.priorityScore;
          valB = b.priorityScore;
          break;
        case 'viviendasTotal':
          valA = a.viviendas.total;
          valB = b.viviendas.total;
          break;
        case 'viviendasColapsadas':
          valA = a.viviendas.totalColapsadas;
          valB = b.viviendas.totalColapsadas;
          break;
        case 'educativo':
          valA = a.infraestructura.educativo;
          valB = b.infraestructura.educativo;
          break;
        case 'infraestructuraHospitalaria':
          valA = a.infraestructura.infraestructuraHospitalaria;
          valB = b.infraestructura.infraestructuraHospitalaria;
          break;
        case 'viasPuentes':
          valA = a.infraestructura.viasPuentes;
          valB = b.infraestructura.viasPuentes;
          break;
        case 'serviciosPublicos':
          valA = a.infraestructura.serviciosPublicos;
          valB = b.infraestructura.serviciosPublicos;
          break;
        case 'personasTotal':
          valA = a.personas.total;
          valB = b.personas.total;
          break;
        default:
          valA = 0;
          valB = 0;
      }

      if (typeof valA === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [filteredData, sortField, sortAsc]);

  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportToCSV = () => {
    const headers = [
      'Municipio',
      'Subregión',
      'Nivel Severidad',
      'Puntaje',
      'Viviendas Total',
      'Viviendas Rurales',
      'Viviendas Urbanas',
      'Viviendas Colapsadas',
      'Educativo',
      'Salud',
      'Vías Puentes',
      'Servicios Públicos',
      'Personas Lesionadas',
      'Personas Fallecidas',
      'Afectaciones Observaciones',
      'Necesidades'
    ];

    const rows = sortedData.map(m => [
      `"${m.nombre}"`,
      `"${m.subregion}"`,
      `"${m.priorityLevel}"`,
      m.priorityScore,
      m.viviendas.total,
      m.viviendas.rural.total,
      m.viviendas.urbana.total,
      m.viviendas.totalColapsadas,
      m.infraestructura.educativo,
      m.infraestructura.infraestructuraHospitalaria,
      m.infraestructura.viasPuentes,
      m.infraestructura.serviciosPublicos,
      m.personas.lesionados,
      m.personas.fallecidos,
      `"${m.afectacionesGenerales.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`,
      `"${m.necesidades.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `EDAN_Antioquia_Matriz_Municipal_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-sm space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h3 className="font-bold text-lg text-white flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
            Matriz y Directorio Territorial EDAN (125 Municipios)
          </h3>
          <p className="text-xs text-slate-400">
            Consulta integral de todas las afectaciones municipales con ordenamiento y búsqueda dinámica.
          </p>
        </div>

        <button
          onClick={exportToCSV}
          className="px-3.5 py-2 rounded-xl bg-emerald-800/80 hover:bg-emerald-700 text-emerald-200 border border-emerald-600/60 text-xs font-bold shadow-lg flex items-center gap-2 transition"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Exportar CSV / Excel
        </button>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar municipio, subregión u observación..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 bg-slate-950/80 border border-slate-700/80 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        {/* Subregion */}
        <select
          value={subregionFilter}
          onChange={(e) => {
            setSubregionFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="ALL">Todas las Subregiones (9)</option>
          <option value="ORIENTE">ORIENTE</option>
          <option value="OCCIDENTE">OCCIDENTE</option>
          <option value="SUROESTE">SUROESTE</option>
          <option value="NORDESTE">NORDESTE</option>
          <option value="NORTE">NORTE</option>
          <option value="URABA">URABA</option>
          <option value="VALLE DE ABURRA">VALLE DE ABURRA</option>
          <option value="MAGDALENA MEDIO">MAGDALENA MEDIO</option>
          <option value="BAJO CAUCA">BAJO CAUCA</option>
        </select>

        {/* Priority */}
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="ALL">Todos los Niveles</option>
          <option value="ALTA">Alta Concentración</option>
          <option value="MEDIA">Atención Intermedia</option>
          <option value="BAJA">Baja / Monitoreo</option>
          <option value="SIN_AFECTACION">Sin Afectación Registrada</option>
        </select>
      </div>

      {/* Table Element */}
      <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60 shadow-inner">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/90 text-slate-300 border-b border-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th onClick={() => handleSort('nombre')} className="py-3 px-3 cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center gap-1">
                    Municipio <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('subregion')} className="py-3 px-3 cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center gap-1">
                    Subregión <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('priorityScore')} className="py-3 px-3 cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center gap-1">
                    Prioridad <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('viviendasTotal')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1">
                    <Home className="w-3 h-3 text-emerald-400" /> Viv. Tot. <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('viviendasColapsadas')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1 text-red-400">
                    Colap. <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('educativo')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1">
                    <GraduationCap className="w-3 h-3 text-blue-400" /> Educ. <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('infraestructuraHospitalaria')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1">
                    <Hospital className="w-3 h-3 text-red-400" /> Salud <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('viasPuentes')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1">
                    <Route className="w-3 h-3 text-amber-400" /> Vías <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th onClick={() => handleSort('serviciosPublicos')} className="py-3 px-3 text-right cursor-pointer hover:text-emerald-400 transition">
                  <div className="flex items-center justify-end gap-1">
                    <Droplets className="w-3 h-3 text-cyan-400" /> Serv. <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    No se encontraron municipios con los criterios seleccionados.
                  </td>
                </tr>
              ) : (
                paginatedData.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-slate-900/70 transition group"
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-100 group-hover:text-emerald-300">
                      {m.nombre}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-400 uppercase text-[10px]">
                      {m.subregion}
                    </td>
                    <td className="py-2.5 px-3">
                      <PriorityBadge level={m.priorityLevel} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                      {m.viviendas.total}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-red-400">
                      {m.viviendas.totalColapsadas > 0 ? m.viviendas.totalColapsadas : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {m.infraestructura.educativo > 0 ? m.infraestructura.educativo : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {m.infraestructura.infraestructuraHospitalaria > 0 ? m.infraestructura.infraestructuraHospitalaria : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {m.infraestructura.viasPuentes > 0 ? m.infraestructura.viasPuentes : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {m.infraestructura.serviciosPublicos > 0 ? m.infraestructura.serviciosPublicos : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => onSelectMunicipio(m)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 text-[11px] font-semibold flex items-center gap-1 mx-auto transition"
                      >
                        <Eye className="w-3 h-3" /> Ficha
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>
            Mostrando{' '}
            <span className="font-bold text-slate-200">
              {filteredData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            a{' '}
            <span className="font-bold text-slate-200">
              {Math.min(currentPage * pageSize, filteredData.length)}
            </span>{' '}
            de <span className="font-bold text-slate-200">{filteredData.length}</span> municipios
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-xs text-slate-300">
              Página {currentPage} de {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
