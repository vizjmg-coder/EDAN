import datasetRaw from '../data/edanDataset.json';
import consolidadoRaw from '../data/consolidadoRef.json';
import subregionsRaw from '../data/subregionsMetadata.json';
import {
  MunicipioData,
  ConsolidadoReference,
  SubregionMeta,
  SubregionName,
  DashboardFilters,
  MapIndicatorKey,
  MapIndicatorOption,
  SubregionSummary,
} from '../types/edan';

const municipalities: MunicipioData[] = datasetRaw as MunicipioData[];
const consolidadoRef: ConsolidadoReference = consolidadoRaw as ConsolidadoReference;
const subregionsMeta: SubregionMeta[] = subregionsRaw as SubregionMeta[];

export const INDICATOR_OPTIONS: MapIndicatorOption[] = [
  { key: 'afectacionGeneral', label: 'Afectación General por Subregión', category: 'General', unit: 'afect.', colorScale: 'reds' },
  { key: 'viviendasTotal', label: 'Viviendas Afectadas (Total)', category: 'Viviendas', unit: 'viv.', colorScale: 'reds' },
  { key: 'viviendasColapsadas', label: 'Viviendas Colapsadas', category: 'Viviendas', unit: 'viv.', colorScale: 'reds' },
  { key: 'viviendasRurales', label: 'Viviendas Rurales Afectadas', category: 'Viviendas', unit: 'viv.', colorScale: 'ambers' },
  { key: 'viviendasUrbanas', label: 'Viviendas Urbanas Afectadas', category: 'Viviendas', unit: 'viv.', colorScale: 'blues' },
  { key: 'viviendasParciales', label: 'Viviendas Afectación Parcial', category: 'Viviendas', unit: 'viv.', colorScale: 'ambers' },
  { key: 'infraestructuraTotal', label: 'Infraestructura Total Comprometida', category: 'Infraestructura', unit: 'edif.', colorScale: 'purples' },
  { key: 'educativo', label: 'Establecimientos Educativos', category: 'Infraestructura', unit: 'sedes', colorScale: 'blues' },
  { key: 'hospitalaria', label: 'Infraestructura Hospitalaria / Salud', category: 'Infraestructura', unit: 'centros', colorScale: 'reds' },
  { key: 'viasPuentes', label: 'Vías y Puentes Afectados', category: 'Infraestructura', unit: 'puntos', colorScale: 'ambers' },
  { key: 'serviciosPublicos', label: 'Servicios Públicos (Agua/Luz)', category: 'Infraestructura', unit: 'redes', colorScale: 'purples' },
  { key: 'religioso', label: 'Escenarios Religiosos / Templos', category: 'Infraestructura', unit: 'templos', colorScale: 'ambers' },
  { key: 'casaCultura', label: 'Casas de la Cultura', category: 'Infraestructura', unit: 'sedes', colorScale: 'purples' },
  { key: 'adminMunicipal', label: 'Administración Municipal / Alcaldías', category: 'Infraestructura', unit: 'sedes', colorScale: 'blues' },
  { key: 'policiaBomberos', label: 'Seguridad y Emergencias (Policía/Bomberos)', category: 'Infraestructura', unit: 'estac.', colorScale: 'blues' },
  { key: 'personasLesionados', label: 'Personas Lesionadas', category: 'Población', unit: 'pers.', colorScale: 'reds' },
  { key: 'personasFallecidos', label: 'Personas Fallecidas', category: 'Población', unit: 'pers.', colorScale: 'reds' },
  { key: 'priorityScore', label: 'Índice Analítico de Severidad', category: 'Prioridad', unit: 'pts', colorScale: 'reds' },
];

export const SUBREGIONES_LIST: SubregionName[] = [
  'ORIENTE',
  'OCCIDENTE',
  'SUROESTE',
  'NORDESTE',
  'NORTE',
  'URABA',
  'VALLE DE ABURRA',
  'MAGDALENA MEDIO',
  'BAJO CAUCA'
];

export function getAllMunicipalities(): MunicipioData[] {
  return municipalities;
}

export function getConsolidadoRef(): ConsolidadoReference {
  return consolidadoRef;
}

export function getSubregionsMeta(): SubregionMeta[] {
  return subregionsMeta;
}

export function getIndicatorOptions(): MapIndicatorOption[] {
  return INDICATOR_OPTIONS;
}

export function getIndicatorValue(m: MunicipioData, key: MapIndicatorKey): number {
  switch (key) {
    case 'afectacionGeneral':
      // Overall general damage score (viviendas + total infraestructura + personas)
      return m.viviendas.total + m.infraestructura.total + (m.personas.total * 5);
    case 'viviendasTotal':
      return m.viviendas.total;
    case 'viviendasAfectadas':
      return m.viviendas.totalAfectadas;
    case 'viviendasRurales':
      return m.viviendas.rural.total;
    case 'viviendasUrbanas':
      return m.viviendas.urbana.total;
    case 'viviendasColapsadas':
      return m.viviendas.totalColapsadas;
    case 'viviendasParciales':
      return m.viviendas.totalParcial;
    case 'infraestructuraTotal':
      return m.infraestructura.total;
    case 'educativo':
      return m.infraestructura.educativo;
    case 'hospitalaria':
      return m.infraestructura.infraestructuraHospitalaria;
    case 'viasPuentes':
      return m.infraestructura.viasPuentes;
    case 'serviciosPublicos':
      return m.infraestructura.serviciosPublicos;
    case 'religioso':
      return m.infraestructura.escenariosReligiosos;
    case 'casaCultura':
      return m.infraestructura.casaDeLaCultura;
    case 'adminMunicipal':
      return m.infraestructura.administracionMunicipal;
    case 'policiaBomberos':
      return m.infraestructura.estacionesDePolicia + m.infraestructura.bomberos;
    case 'personasLesionados':
      return m.personas.lesionados;
    case 'personasFallecidos':
      return m.personas.fallecidos;
    case 'priorityScore':
      return m.priorityScore;
    default:
      return 0;
  }
}

export function filterMunicipalities(filters: DashboardFilters): MunicipioData[] {
  return municipalities.filter(m => {
    if (filters.subregion !== 'ALL' && m.subregion !== filters.subregion) {
      return false;
    }
    if (filters.municipio !== 'ALL' && m.nombre !== filters.municipio && m.id !== filters.municipio) {
      return false;
    }
    if (filters.rangoPrioridad !== 'ALL' && m.priorityLevel !== filters.rangoPrioridad) {
      return false;
    }
    if (filters.zona === 'RURAL' && m.viviendas.rural.total === 0) {
      return false;
    }
    if (filters.zona === 'URBANA' && m.viviendas.urbana.total === 0) {
      return false;
    }
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const munNorm = m.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const subNorm = m.subregion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const affNorm = m.afectacionesGenerales.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!munNorm.includes(term) && !subNorm.includes(term) && !affNorm.includes(term)) {
        return false;
      }
    }
    return true;
  });
}

export function calculateAggregatedKPIs(data: MunicipioData[]) {
  const initial = {
    totalMunicipios: data.length,
    municipiosAfectados: 0,
    municipiosSinAfectacion: 0,
    viviendasTotal: 0,
    viviendasRurales: 0,
    ruralAfectadas: 0,
    ruralParcial: 0,
    ruralColapsadas: 0,
    viviendasUrbanas: 0,
    urbanaAfectadas: 0,
    urbanaParcial: 0,
    urbanaColapsadas: 0,
    totalAfectadas: 0,
    totalParcial: 0,
    totalColapsadas: 0,
    infraestructuraTotal: 0,
    educativo: 0,
    establecimientosComerciales: 0,
    infraestructuraHospitalaria: 0,
    escenariosReligiosos: 0,
    administracionMunicipal: 0,
    cementerios: 0,
    viasPuentes: 0,
    bomberos: 0,
    hoteles: 0,
    biblioteca: 0,
    centrosCarcelarios: 0,
    serviciosPublicos: 0,
    escenariosDeportivos: 0,
    casaDeLaCultura: 0,
    plazaDeMercado: 0,
    estacionesDePolicia: 0,
    personasLesionados: 0,
    personasFallecidos: 0,
    mascotasAtendidos: 0,
    mascotasFallecidos: 0,
    prioridadAltaCount: 0,
    prioridadMediaCount: 0,
    prioridadBajaCount: 0,
  };

  return data.reduce((acc, m) => {
    if (m.hasAfectacion) {
      acc.municipiosAfectados++;
    } else {
      acc.municipiosSinAfectacion++;
    }

    if (m.priorityLevel === 'ALTA') acc.prioridadAltaCount++;
    if (m.priorityLevel === 'MEDIA') acc.prioridadMediaCount++;
    if (m.priorityLevel === 'BAJA') acc.prioridadBajaCount++;

    acc.viviendasTotal += m.viviendas.total;
    acc.viviendasRurales += m.viviendas.rural.total;
    acc.ruralAfectadas += m.viviendas.rural.afectadas;
    acc.ruralParcial += m.viviendas.rural.parcial;
    acc.ruralColapsadas += m.viviendas.rural.colapsadas;

    acc.viviendasUrbanas += m.viviendas.urbana.total;
    acc.urbanaAfectadas += m.viviendas.urbana.afectadas;
    acc.urbanaParcial += m.viviendas.urbana.parcial;
    acc.urbanaColapsadas += m.viviendas.urbana.colapsadas;

    acc.totalAfectadas += m.viviendas.totalAfectadas;
    acc.totalParcial += m.viviendas.totalParcial;
    acc.totalColapsadas += m.viviendas.totalColapsadas;

    acc.infraestructuraTotal += m.infraestructura.total;
    acc.educativo += m.infraestructura.educativo;
    acc.establecimientosComerciales += m.infraestructura.establecimientosComerciales;
    acc.infraestructuraHospitalaria += m.infraestructura.infraestructuraHospitalaria;
    acc.escenariosReligiosos += m.infraestructura.escenariosReligiosos;
    acc.administracionMunicipal += m.infraestructura.administracionMunicipal;
    acc.cementerios += m.infraestructura.cementerios;
    acc.viasPuentes += m.infraestructura.viasPuentes;
    acc.bomberos += m.infraestructura.bomberos;
    acc.hoteles += m.infraestructura.hoteles;
    acc.biblioteca += m.infraestructura.biblioteca;
    acc.centrosCarcelarios += m.infraestructura.centrosCarcelarios;
    acc.serviciosPublicos += m.infraestructura.serviciosPublicos;
    acc.escenariosDeportivos += m.infraestructura.escenariosDeportivos;
    acc.casaDeLaCultura += m.infraestructura.casaDeLaCultura;
    acc.plazaDeMercado += m.infraestructura.plazaDeMercado;
    acc.estacionesDePolicia += m.infraestructura.estacionesDePolicia;

    acc.personasLesionados += m.personas.lesionados;
    acc.personasFallecidos += m.personas.fallecidos;
    acc.mascotasAtendidos += m.mascotas.atendidos;
    acc.mascotasFallecidos += m.mascotas.fallecidos;

    return acc;
  }, initial);
}

export function getSubregionSummaries(data: MunicipioData[]): SubregionSummary[] {
  const map: Record<SubregionName, SubregionSummary> = {} as Record<SubregionName, SubregionSummary>;

  SUBREGIONES_LIST.forEach(sub => {
    map[sub] = {
      subregion: sub,
      municipioCount: 0,
      municipiosAfectados: 0,
      viviendasTotal: 0,
      viviendasRurales: 0,
      viviendasUrbanas: 0,
      viviendasColapsadas: 0,
      infraestructuraTotal: 0,
      educativo: 0,
      hospitalaria: 0,
      viasPuentes: 0,
      serviciosPublicos: 0,
      personasLesionados: 0,
      personasFallecidos: 0,
      altaPrioridadCount: 0
    };
  });

  data.forEach(m => {
    const s = map[m.subregion];
    if (!s) return;
    s.municipioCount++;
    if (m.hasAfectacion) s.municipiosAfectados++;
    s.viviendasTotal += m.viviendas.total;
    s.viviendasRurales += m.viviendas.rural.total;
    s.viviendasUrbanas += m.viviendas.urbana.total;
    s.viviendasColapsadas += m.viviendas.totalColapsadas;
    s.infraestructuraTotal += m.infraestructura.total;
    s.educativo += m.infraestructura.educativo;
    s.hospitalaria += m.infraestructura.infraestructuraHospitalaria;
    s.viasPuentes += m.infraestructura.viasPuentes;
    s.serviciosPublicos += m.infraestructura.serviciosPublicos;
    s.personasLesionados += m.personas.lesionados;
    s.personasFallecidos += m.personas.fallecidos;
    if (m.priorityLevel === 'ALTA') s.altaPrioridadCount++;
  });

  return Object.values(map).sort((a, b) => b.viviendasTotal - a.viviendasTotal);
}

export function getTopRankedMunicipalities(
  data: MunicipioData[],
  metric: MapIndicatorKey,
  limit = 10
): { municipio: MunicipioData; value: number }[] {
  return data
    .map(m => ({ municipio: m, value: getIndicatorValue(m, metric) }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function getReportedNeeds(data: MunicipioData[]) {
  return data
    .filter(m => m.necesidades && m.necesidades.trim().length > 0)
    .map(m => ({
      municipio: m.nombre,
      subregion: m.subregion,
      necesidades: m.necesidades,
      priorityLevel: m.priorityLevel,
      viviendasColapsadas: m.viviendas.totalColapsadas,
      hospitalaria: m.infraestructura.infraestructuraHospitalaria,
      serviciosPublicos: m.infraestructura.serviciosPublicos
    }));
}

export function getAuditComparison() {
  const kpis = calculateAggregatedKPIs(municipalities);
  const items = consolidadoRef.items;

  const compareMap = [
    { label: 'Total Viviendas', calc: kpis.viviendasTotal, refKey: 'TOTAL_VIVIENDAS' },
    { label: 'Viviendas Rurales', calc: kpis.viviendasRurales, refKey: 'TOTAL_RURALES' },
    { label: 'Rurales Afectadas', calc: kpis.ruralAfectadas, refKey: 'RURAL_AFECTADAS' },
    { label: 'Rurales Parciales', calc: kpis.ruralParcial, refKey: 'RURAL_PARCIAL' },
    { label: 'Rurales Colapsadas', calc: kpis.ruralColapsadas, refKey: 'RURAL_COLAPSADAS' },
    { label: 'Viviendas Urbanas', calc: kpis.viviendasUrbanas, refKey: 'TOTAL_URBANAS' },
    { label: 'Urbanas Afectadas', calc: kpis.urbanaAfectadas, refKey: 'URBANA_AFECTADAS' },
    { label: 'Urbanas Parciales', calc: kpis.urbanaParcial, refKey: 'URBANA_PARCIAL' },
    { label: 'Urbanas Colapsadas', calc: kpis.urbanaColapsadas, refKey: 'URBANA_COLAPSADAS' },
    { label: 'Establecimientos Educativos', calc: kpis.educativo, refKey: 'EDUCATIVO' },
    { label: 'Infraestructura Hospitalaria', calc: kpis.infraestructuraHospitalaria, refKey: 'INFRAESTRUCTURA_HOSPITALARIA' },
    { label: 'Escenarios Religiosos', calc: kpis.escenariosReligiosos, refKey: 'ESCENARIOS_RELIGIOSOS' },
    { label: 'Administración Municipal', calc: kpis.administracionMunicipal, refKey: 'ADMINISTRACION_MUNICIPAL' },
    { label: 'Vías y Puentes', calc: kpis.viasPuentes, refKey: 'VIAS_PUENTES' },
    { label: 'Servicios Públicos', calc: kpis.serviciosPublicos, refKey: 'SERVICIOS_PUBLICOS' },
    { label: 'Establecimientos Comerciales', calc: kpis.establecimientosComerciales, refKey: 'ESTABLECIMIENTOS_COMERCIALES' },
    { label: 'Casa de la Cultura', calc: kpis.casaDeLaCultura, refKey: 'CASA_DE_LA_CULTURA' },
    { label: 'Escenarios Deportivos', calc: kpis.escenariosDeportivos, refKey: 'ESCENARIOS_DEPORTIVOS' },
    { label: 'Estaciones de Policía', calc: kpis.estacionesDePolicia, refKey: 'ESTACIONES_DE_POLICIA' },
    { label: 'Bomberos', calc: kpis.bomberos, refKey: 'BOMBEROS' },
    { label: 'Cementerios', calc: kpis.cementerios, refKey: 'CEMENTERIOS' },
    { label: 'Bibliotecas', calc: kpis.biblioteca, refKey: 'BIBLIOTECA' },
    { label: 'Centros Carcelarios', calc: kpis.centrosCarcelarios, refKey: 'CENTROS_CARCELARIOS' },
    { label: 'Plazas de Mercado', calc: kpis.plazaDeMercado, refKey: 'PLAZA_DE_MERCADO' },
    { label: 'Hoteles', calc: kpis.hoteles, refKey: 'HOTELES' },
    { label: 'Personas Lesionadas', calc: kpis.personasLesionados, refKey: 'PERSONAS_LESIONADOS' },
    { label: 'Personas Fallecidas', calc: kpis.personasFallecidos, refKey: 'PERSONAS_FALLECIDOS' },
    { label: 'Municipios con Afectaciones', calc: kpis.municipiosAfectados, refKey: 'MUNICIPIOS_CON_AFECTACIONES' },
    { label: 'Sin Afectaciones Registradas', calc: kpis.municipiosSinAfectacion, refKey: 'SIN_AFECTACIONES' },
  ];

  return compareMap.map(c => {
    const item = items[c.refKey];
    const consolidadoVal = item ? item.total : 0;
    const obs = item ? item.obs : '';
    const match = c.calc === consolidadoVal;
    return {
      item: c.label,
      calculated: c.calc,
      consolidado: consolidadoVal,
      match,
      diff: c.calc - consolidadoVal,
      obs
    };
  });
}
