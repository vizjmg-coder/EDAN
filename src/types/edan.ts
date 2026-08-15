export type SubregionName =
  | 'ORIENTE'
  | 'OCCIDENTE'
  | 'SUROESTE'
  | 'NORDESTE'
  | 'NORTE'
  | 'URABA'
  | 'VALLE DE ABURRA'
  | 'MAGDALENA MEDIO'
  | 'BAJO CAUCA';

export type PriorityLevel = 'ALTA' | 'MEDIA' | 'BAJA' | 'SIN_AFECTACION';

export type ZoneFilter = 'ALL' | 'RURAL' | 'URBANA';

export interface ViviendaBreakdown {
  total: number;
  rural: {
    total: number;
    afectadas: number;
    parcial: number;
    colapsadas: number;
  };
  urbana: {
    total: number;
    afectadas: number;
    parcial: number;
    colapsadas: number;
  };
  totalAfectadas: number;
  totalParcial: number;
  totalColapsadas: number;
  detalle: {
    averiadas: number;
    ubicacionAveriadas: string;
    colapsadas: number;
    ubicacionColapsadas: string;
    deterioroEstructural: number;
    ubicacionDeterioro: string;
    actualizaciones: string;
  } | null;
}

export interface InfraestructuraBreakdown {
  total: number;
  educativo: number;
  establecimientosComerciales: number;
  infraestructuraHospitalaria: number;
  escenariosReligiosos: number;
  administracionMunicipal: number;
  cementerios: number;
  viasPuentes: number;
  bomberos: number;
  hoteles: number;
  biblioteca: number;
  centrosCarcelarios: number;
  serviciosPublicos: number;
  escenariosDeportivos: number;
  casaDeLaCultura: number;
  plazaDeMercado: number;
  estacionesDePolicia: number;
}

export interface PersonasBreakdown {
  lesionados: number;
  fallecidos: number;
  total: number;
}

export interface MascotasBreakdown {
  atendidos: number;
  fallecidos: number;
}

export interface MunicipioData {
  id: string;
  nombre: string;
  subregion: SubregionName;
  hasAfectacion: boolean;
  priorityScore: number;
  priorityLevel: PriorityLevel;
  afectacionesGenerales: string;
  necesidades: string;
  viviendas: ViviendaBreakdown;
  infraestructura: InfraestructuraBreakdown;
  personas: PersonasBreakdown;
  mascotas: MascotasBreakdown;
}

export interface SubregionMeta {
  name: SubregionName;
  bbox: [number, number, number, number];
  center: [number, number];
  municipioCount: number;
  municipios: string[];
}

export interface ConsolidadoItem {
  section: string;
  item: string;
  total: number;
  obs: string;
}

export interface ConsolidadoReference {
  fechaCorte: string;
  horaCorte: string;
  items: Record<string, { total: number; obs: string; section?: string }>;
  raw: ConsolidadoItem[];
}

export interface DashboardFilters {
  subregion: SubregionName | 'ALL';
  municipio: string | 'ALL';
  indicador: MapIndicatorKey;
  zona: ZoneFilter;
  rangoPrioridad: PriorityLevel | 'ALL';
  searchTerm: string;
}

export type MapIndicatorKey =
  | 'afectacionGeneral'
  | 'viviendasTotal'
  | 'viviendasAfectadas'
  | 'viviendasRurales'
  | 'viviendasUrbanas'
  | 'viviendasColapsadas'
  | 'viviendasParciales'
  | 'infraestructuraTotal'
  | 'educativo'
  | 'hospitalaria'
  | 'viasPuentes'
  | 'serviciosPublicos'
  | 'religioso'
  | 'casaCultura'
  | 'adminMunicipal'
  | 'policiaBomberos'
  | 'personasLesionados'
  | 'personasFallecidos'
  | 'priorityScore';

export interface MapIndicatorOption {
  key: MapIndicatorKey;
  label: string;
  category: 'General' | 'Viviendas' | 'Infraestructura' | 'Población' | 'Prioridad';
  unit: string;
  colorScale: 'reds' | 'ambers' | 'blues' | 'purples' | 'emeralds';
}

export interface SubregionSummary {
  subregion: SubregionName;
  municipioCount: number;
  municipiosAfectados: number;
  viviendasTotal: number;
  viviendasRurales: number;
  viviendasUrbanas: number;
  viviendasColapsadas: number;
  infraestructuraTotal: number;
  educativo: number;
  hospitalaria: number;
  viasPuentes: number;
  serviciosPublicos: number;
  personasLesionados: number;
  personasFallecidos: number;
  altaPrioridadCount: number;
}
