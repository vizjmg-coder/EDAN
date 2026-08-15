import jsPDF from 'jspdf';
import geoDataRaw from '../data/antioquiaGeo.json';
import { MunicipioData, DashboardFilters, SubregionSummary, MapIndicatorKey } from '../types/edan';
import {
  calculateAggregatedKPIs,
  getTopRankedMunicipalities,
  getReportedNeeds,
  getIndicatorValue,
  INDICATOR_OPTIONS,
} from './dataService';

// ─────────────────────────────────────────────────────────
// PURE VECTOR MAP — draws GeoJSON polygons directly in jsPDF
// ─────────────────────────────────────────────────────────
const LEGEND_H = 18; // mm reserved at bottom of the map box for the legend

function drawVectorMap(
  doc: jsPDF,
  filteredMunicipalities: MunicipioData[],
  selectedSubregion: string,
  indicatorKey: MapIndicatorKey,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const allFeatures = (geoDataRaw as any).features || [];

  const targetFeatures =
    selectedSubregion === 'ALL'
      ? allFeatures
      : allFeatures.filter((f: any) => f.properties.subregion === selectedSubregion);

  const featuresToProject = targetFeatures.length > 0 ? targetFeatures : allFeatures;
  const polyH = boxH - LEGEND_H;

  // ── Compute bounding box of the features to render ──
  let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
  const visitCoord = (coord: [number, number]) => {
    if (coord[0] < minLng) minLng = coord[0];
    if (coord[0] > maxLng) maxLng = coord[0];
    if (coord[1] < minLat) minLat = coord[1];
    if (coord[1] > maxLat) maxLat = coord[1];
  };

  featuresToProject.forEach((feat: any) => {
    const g = feat.geometry;
    if (g.type === 'Polygon') g.coordinates.forEach((r: any) => r.forEach(visitCoord));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach((r: any) => r.forEach(visitCoord)));
  });

  const PAD = 0.06;
  const lngPad = (maxLng - minLng) * PAD;
  const latPad = (maxLat - minLat) * PAD;
  minLng -= lngPad; maxLng += lngPad;
  minLat -= latPad; maxLat += latPad;

  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;
  const centerLat = (minLat + maxLat) / 2;
  const latCos = Math.cos((centerLat * Math.PI) / 180);

  const geoAspect = (lngSpan * latCos) / latSpan;
  const polyAspect = boxW / polyH;

  let scale: number, offsetX: number, offsetY: number;
  if (geoAspect > polyAspect) {
    scale = boxW / (lngSpan * latCos);
    offsetX = boxX;
    offsetY = boxY + (polyH - latSpan * scale) / 2;
  } else {
    scale = polyH / latSpan;
    offsetX = boxX + (boxW - lngSpan * latCos * scale) / 2;
    offsetY = boxY;
  }

  const projectX = (lng: number) => offsetX + (lng - minLng) * latCos * scale;
  const projectY = (lat: number) => offsetY + (maxLat - lat) * scale;

  const dataMap = new Map<string, MunicipioData>();
  filteredMunicipalities.forEach(m => dataMap.set(m.id, m));

  const vals = filteredMunicipalities.map(m => getIndicatorValue(m, indicatorKey)).filter(v => v > 0);
  const maxVal = vals.length > 0 ? Math.max(...vals) : 1;

  const hexToRgb = (hex: string): [number, number, number] => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
  };

  const getColorRgb = (val: number, hasRecord: boolean): [number, number, number] => {
    if (!hasRecord) return hexToRgb('#334155');
    if (val === 0) return hexToRgb('#94a3b8');  // grey: no damage
    const ratio = Math.min(val / maxVal, 1);
    if (ratio > 0.8) return hexToRgb('#7f1d1d');
    if (ratio > 0.6) return hexToRgb('#b91c1c');
    if (ratio > 0.4) return hexToRgb('#dc2626');
    if (ratio > 0.2) return hexToRgb('#f59e0b');
    return hexToRgb('#fbbf24');
  };

  const drawRing = (ring: [number, number][], fill: [number, number, number], stroke: [number, number, number]) => {
    if (ring.length < 3) return;
    doc.setFillColor(fill[0], fill[1], fill[2]);
    doc.setDrawColor(stroke[0], stroke[1], stroke[2]);
    doc.setLineWidth(0.12);

    const startX = projectX(ring[0][0]);
    const startY = projectY(ring[0][1]);
    const lines: [number, number][] = [];
    for (let i = 1; i < ring.length; i++) {
      lines.push([
        projectX(ring[i][0]) - (i === 1 ? startX : projectX(ring[i - 1][0])),
        projectY(ring[i][1]) - (i === 1 ? startY : projectY(ring[i - 1][1])),
      ]);
    }
    lines.push([
      startX - projectX(ring[ring.length - 1][0]),
      startY - projectY(ring[ring.length - 1][1]),
    ]);
    (doc as any).lines(lines, startX, startY, [1, 1], 'FD', true);
  };

  // Draw only the filtered features (no background dark clutter)
  featuresToProject.forEach((feat: any) => {
    const m = dataMap.get(feat.properties.canonName);
    const val = m ? getIndicatorValue(m, indicatorKey) : 0;
    const fill = getColorRgb(val, !!m);
    const stroke: [number, number, number] = [15, 23, 42];
    const g = feat.geometry;
    if (g.type === 'Polygon') g.coordinates.forEach((r: any) => drawRing(r, fill, stroke));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach((r: any) => drawRing(r, fill, stroke)));
  });

  // Municipality name labels when subregion is filtered
  if (selectedSubregion !== 'ALL' && featuresToProject.length <= 30) {
    featuresToProject.forEach((feat: any) => {
      const g = feat.geometry;
      let avgLng = 0, avgLat = 0, n = 0;
      const accum = (r: [number, number][]) => r.forEach(c => { avgLng += c[0]; avgLat += c[1]; n++; });
      if (g.type === 'Polygon') g.coordinates.forEach(accum);
      else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach(accum));
      if (n === 0) return;

      const cx = projectX(avgLng / n);
      const cy = projectY(avgLat / n);

      if (cx < boxX + 1 || cx > boxX + boxW - 1 || cy < boxY + 1 || cy > boxY + polyH - 1) return;

      const nombre = (feat.properties.nombre || feat.properties.canonName || '').slice(0, 11);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(4.8);
      doc.setTextColor(255, 255, 255);
      doc.text(nombre, cx, cy, { align: 'center', baseline: 'middle' });
    });
  }

  // Draw Legend inside the box at the bottom strip
  drawMapLegend(doc, boxX, boxY + polyH, boxW, LEGEND_H, maxVal, indicatorKey, selectedSubregion);
}

function drawMapLegend(
  doc: jsPDF,
  lgX: number,
  lgY: number,
  lgW: number,
  lgTotalH: number,
  maxVal: number,
  indicatorKey: MapIndicatorKey,
  selectedSubregion: string
) {
  doc.setFillColor(10, 18, 32);
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0);
  doc.rect(lgX, lgY, lgW, lgTotalH, 'F');

  const PAD_X = 6;
  const barW = lgW - PAD_X * 2;
  const barX = lgX + PAD_X;

  const activeOpt = INDICATOR_OPTIONS.find(o => o.key === indicatorKey);
  const unit = activeOpt?.unit || '';
  const title = selectedSubregion === 'ALL'
    ? 'Distribución Territorial de Afectaciones'
    : `Subregión ${selectedSubregion}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(167, 243, 208);
  doc.text(title, lgX + lgW / 2, lgY + 4, { align: 'center' });

  const colors: [number, number, number][] = [
    [148, 163, 184],
    [251, 191, 36],
    [245, 158, 11],
    [234, 88, 12],
    [220, 38, 38],
    [127, 29, 29],
  ];
  const segW = barW / colors.length;
  const barY = lgY + 6;
  const barH = 4.5;

  colors.forEach(([r, g, b], i) => {
    doc.setFillColor(r, g, b);
    const rx = barX + i * segW;
    if (i === 0) doc.roundedRect(rx, barY, segW, barH, 1, 0, 'F');
    else if (i === colors.length - 1) doc.roundedRect(rx, barY, segW, barH, 0, 1, 'F');
    else doc.rect(rx, barY, segW, barH, 'F');
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.8);
  doc.setTextColor(203, 213, 225);
  doc.text('0 (Sin afect.)', barX, lgY + lgTotalH - 2);
  doc.text(`${Math.round(maxVal / 2).toLocaleString('es-CO')}`, barX + barW / 2, lgY + lgTotalH - 2, { align: 'center' });
  doc.text(`Máx: ${maxVal.toLocaleString('es-CO')} ${unit}`, barX + barW, lgY + lgTotalH - 2, { align: 'right' });
}

// ─────────────────────────────────────────────────────────
// SHARED LANDSCAPE PAGE HEADER (297mm x 210mm)
// ─────────────────────────────────────────────────────────
function drawPageHeaderLandscape(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  pageNumber: number,
  totalPages: number,
  subheaderText: string
) {
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, pageWidth, 18, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 18, pageWidth, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('GOBERNACIÓN DE ANTIOQUIA — SISTEMA EDAN', 14, 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(167, 243, 208);
  doc.text(`EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES | CORTE: 13 AGO 2026 11:25 AM | ${subheaderText}`, 14, 14);

  // Right side date/time badge
  doc.setFontSize(6.5);
  doc.setTextColor(209, 250, 229);
  doc.text(`Emitido: ${new Date().toLocaleString('es-CO')}`, pageWidth - 14, 11, { align: 'right' });

  // Footer
  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 116, 139);
  doc.text(`Documento Oficial — Plataforma EDAN Antioquia — Gestión del Riesgo y Sala de Crisis`, 14, pageHeight - 5.5);
  doc.text(`Página ${pageNumber} de ${totalPages}`, pageWidth - 14, pageHeight - 5.5, { align: 'right' });
}

// ─────────────────────────────────────────────────────────
// MAIN EXPORT FUNCTION — ALL LANDSCAPE A4 (297 x 210 mm)
// Multi-page Pagination for all affected / filtered municipalities
// ─────────────────────────────────────────────────────────
export async function exportDashboardToPDF(
  filteredMunicipalities: MunicipioData[],
  filters: DashboardFilters,
  subregionSummaries: SubregionSummary[],
  reportTitle = 'Informe_Ejecutivo_EDAN_Antioquia'
) {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = 297;
  const pageHeight = 210;

  const kpis = calculateAggregatedKPIs(filteredMunicipalities);
  const activeIndicatorOption = INDICATOR_OPTIONS.find(o => o.key === filters.indicador);

  // Prepare full datasets — All impacted municipalities (106 in Antioquia)
  const impactedMunicipalities = [...filteredMunicipalities]
    .filter(m => m.hasAfectacion)
    .sort((a, b) => b.priorityScore - a.priorityScore || b.viviendas.total - a.viviendas.total);

  const targetMunicipalities = impactedMunicipalities.length > 0 ? impactedMunicipalities : filteredMunicipalities;

  const infraList = [...filteredMunicipalities]
    .filter(m => m.infraestructura.total > 0)
    .sort((a, b) => b.infraestructura.total - a.infraestructura.total);

  const needsList = getReportedNeeds(filteredMunicipalities);

  // Pagination calculation (24 table rows per page, 8 need cards per page)
  const ROWS_PER_PAGE = 24;
  const CARDS_PER_PAGE = 8;

  const vivPages = Math.max(1, Math.ceil(targetMunicipalities.length / ROWS_PER_PAGE));
  const infraPages = Math.max(1, Math.ceil(Math.max(infraList.length, 1) / ROWS_PER_PAGE));
  const needsPages = Math.max(1, Math.ceil(Math.max(needsList.length, 1) / CARDS_PER_PAGE));

  const totalPages = 1 + vivPages + infraPages + needsPages;
  let currentPage = 1;

  // ══════════════════════════════════════════════════════
  // PAGE 1 (LANDSCAPE) — RESUMEN EJECUTIVO + MAPA + SÍNTESIS
  // ══════════════════════════════════════════════════════
  drawPageHeaderLandscape(doc, pageWidth, pageHeight, currentPage++, totalPages, 'INFORME SITUACIONAL Y SÍNTESIS TERRITORIAL');

  // Top Section: Title Box (Left) + 4 KPI Cards (Right)
  let topY = 23;
  const titleBoxW = 100;
  const titleBoxH = 20;

  // Title Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, topY, titleBoxW, titleBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  const filterLabel =
    filters.subregion === 'ALL'
      ? `CONSOLIDADO DEPARTAMENTAL (${targetMunicipalities.length} MUNIC. IMPACTADOS)`
      : `SUBREGIÓN ${filters.subregion} (${targetMunicipalities.length} MUNIC. IMPACTADOS)`;
  doc.text(`REPORTE: ${filterLabel}`, 18, topY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Filtros: Subregión ${filters.subregion} | Municipio ${filters.municipio} | Indicador: ${activeIndicatorOption?.label || 'General'}`,
    18, topY + 14
  );

  // 4 KPI Cards along the top right
  const kpiStartX = 14 + titleBoxW + 5;
  const kpiAvailableW = pageWidth - 14 - kpiStartX;
  const cardW = (kpiAvailableW - 9) / 4;
  const cardH = 20;

  const kpiDefs = [
    {
      bg: [240, 253, 244] as [number, number, number],
      border: [167, 243, 208] as [number, number, number],
      titleColor: [22, 101, 52] as [number, number, number],
      title: 'TOTAL VIVIENDAS',
      value: kpis.viviendasTotal.toLocaleString('es-CO'),
      sub: `R:${kpis.viviendasRurales} | U:${kpis.viviendasUrbanas} | Col:${kpis.totalColapsadas}`,
    },
    {
      bg: [239, 246, 255] as [number, number, number],
      border: [147, 197, 253] as [number, number, number],
      titleColor: [29, 78, 216] as [number, number, number],
      title: 'SEDES EDUCATIVAS',
      value: kpis.educativo.toLocaleString('es-CO'),
      sub: 'Colegios y escuelas oficiales',
    },
    {
      bg: [255, 251, 235] as [number, number, number],
      border: [252, 211, 77] as [number, number, number],
      titleColor: [146, 64, 14] as [number, number, number],
      title: 'INFRAESTRUCTURA CRÍTICA',
      value: (kpis.infraestructuraHospitalaria + kpis.viasPuentes + kpis.serviciosPublicos).toLocaleString('es-CO'),
      sub: `Salud:${kpis.infraestructuraHospitalaria} | Vías:${kpis.viasPuentes} | Redes:${kpis.serviciosPublicos}`,
    },
    {
      bg: [255, 241, 242] as [number, number, number],
      border: [254, 182, 182] as [number, number, number],
      titleColor: [153, 27, 27] as [number, number, number],
      title: 'PERSONAS AFECTADAS',
      value: (kpis.personasLesionados + kpis.personasFallecidos).toLocaleString('es-CO'),
      sub: `Lesionados:${kpis.personasLesionados} | Fallecidos:${kpis.personasFallecidos}`,
    },
  ];

  kpiDefs.forEach((k, i) => {
    const cx = kpiStartX + i * (cardW + 3);
    doc.setFillColor(...k.bg);
    doc.setDrawColor(...k.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, topY, cardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...k.titleColor);
    doc.text(k.title, cx + 3, topY + 5.2);

    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42);
    doc.text(k.value, cx + 3, topY + 12.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(71, 85, 105);
    doc.text(k.sub, cx + 3, topY + 17.5);
  });

  // Main Middle Area: Vector Map (Left 126mm) + Subregion Bars / Top Muni (Right Top) + Synthesis (Right Bottom)
  const mapX = 14;
  const mapY = topY + titleBoxH + 4;
  const mapW = 126;
  const mapH = 153;

  // Map Box (Dark background)
  doc.setFillColor(15, 23, 42);
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.3);
  doc.roundedRect(mapX, mapY, mapW, mapH, 2, 2, 'FD');

  // Pure Vector Map
  drawVectorMap(
    doc,
    filteredMunicipalities,
    filters.subregion,
    filters.indicador,
    mapX + 2, mapY + 2,
    mapW - 4, mapH - 4
  );

  // Map Outline Border
  doc.setFillColor(0, 0, 0, 0);
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.4);
  doc.roundedRect(mapX, mapY, mapW, mapH, 2, 2, 'D');

  // Right Side Top: Subregion Bars or Top Municipalities
  const rightX = mapX + mapW + 5;
  const rightW = pageWidth - 14 - rightX;
  const rightTopH = 88;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(rightX, mapY, rightW, rightTopH, 2, 2, 'FD');

  if (filters.subregion === 'ALL') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('AFECTACIÓN GENERAL POR SUBREGIÓN', rightX + 5, mapY + 6.5);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Distribución total de viviendas y municipios afectados en el departamento', rightX + 5, mapY + 10.5);

    const maxSub = Math.max(...subregionSummaries.map(s => s.viviendasTotal), 1);
    let sbY = mapY + 16;
    const barAreaW = rightW - 55;

    subregionSummaries.slice(0, 9).forEach(s => {
      const name = s.subregion.length > 15 ? s.subregion.slice(0, 14) + '.' : s.subregion;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(30, 41, 59);
      doc.text(name, rightX + 5, sbY + 2.5);

      doc.text(`${s.viviendasTotal.toLocaleString('es-CO')} viv.`, rightX + rightW - 5, sbY + 2.5, { align: 'right' });

      const barX = rightX + 32;
      const barW = barAreaW;
      const fillW = Math.max((s.viviendasTotal / maxSub) * barW, s.viviendasTotal > 0 ? 2 : 1);

      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barX, sbY, barW, 3.2, 0.6, 0.6, 'F');

      const ratio = s.viviendasTotal / maxSub;
      if (ratio > 0.6) doc.setFillColor(185, 28, 28);
      else if (ratio > 0.3) doc.setFillColor(234, 88, 12);
      else if (ratio > 0.05) doc.setFillColor(245, 158, 11);
      else doc.setFillColor(148, 163, 184);

      if (s.viviendasTotal > 0) {
        doc.roundedRect(barX, sbY, fillW, 3.2, 0.6, 0.6, 'F');
      }

      sbY += 7.5;
    });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(6, 78, 59);
    doc.text(`SUBREGIÓN ${filters.subregion} — MUNICIPIOS CON MAYOR AFECTACIÓN`, rightX + 5, mapY + 6.5);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Ranking de daños en viviendas dentro de la subregión (${filteredMunicipalities.length} analizados)`, rightX + 5, mapY + 10.5);

    const top8 = [...filteredMunicipalities]
      .sort((a, b) => b.viviendas.total - a.viviendas.total)
      .slice(0, 8);
    const maxMun = Math.max(...top8.map(m => m.viviendas.total), 1);

    let sbY = mapY + 16;
    top8.forEach((m, idx) => {
      const label = `${idx + 1}. ${m.nombre}`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(30, 41, 59);
      doc.text(label, rightX + 5, sbY + 2.5);

      doc.text(`${m.viviendas.total.toLocaleString('es-CO')} viv.`, rightX + rightW - 5, sbY + 2.5, { align: 'right' });

      const barX = rightX + 42;
      const barW = rightW - 68;
      const fillW = Math.max((m.viviendas.total / maxMun) * barW, m.viviendas.total > 0 ? 2 : 1);

      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barX, sbY, barW, 3.2, 0.6, 0.6, 'F');

      doc.setFillColor(234, 88, 12);
      if (m.viviendas.total > 0) {
        doc.roundedRect(barX, sbY, fillW, 3.2, 0.6, 0.6, 'F');
      }

      sbY += 8.2;
    });
  }

  // Right Side Bottom: Synthesis Notes
  const rightBottomY = mapY + rightTopH + 4;
  const rightBottomH = mapH - rightTopH - 4;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(rightX, rightBottomY, rightW, rightBottomH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(6, 78, 59);
  doc.text('SÍNTESIS DE EVALUACIÓN DE DAÑOS Y GESTIÓN INSTITUCIONAL', rightX + 5, rightBottomY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(51, 65, 85);

  const notes = [
    `• Municipios Evaluados: ${filteredMunicipalities.length} en ${filters.subregion === 'ALL' ? 'Antioquia' : `la subregión ${filters.subregion}`}. ${kpis.municipiosAfectados} con daños reportados y ${kpis.municipiosSinAfectacion} sin afectación.`,
    `• Viviendas: ${kpis.viviendasTotal.toLocaleString('es-CO')} viviendas comprometidas (${kpis.viviendasRurales} sector rural, ${kpis.viviendasUrbanas} cascos urbanos). Colapsos estructurales: ${kpis.totalColapsadas}.`,
    `• Educación y Salud: ${kpis.educativo} sedes educativas afectadas y ${kpis.infraestructuraHospitalaria} centros hospitalarios comprometidos.`,
    `• Vías y Servicios: ${kpis.viasPuentes} puntos críticos en vías/puentes y ${kpis.serviciosPublicos} afectaciones en redes de servicios públicos.`,
    `• Población: ${kpis.personasLesionados} lesionados y ${kpis.personasFallecidos} personas fallecidas registradas al corte oficial.`,
  ];

  notes.forEach((n, i) => doc.text(n, rightX + 5, rightBottomY + 11.5 + i * 4.8));

  // ══════════════════════════════════════════════════════
  // MATRIZ DE VIVIENDAS Y AFECTACIONES (Multi-página)
  // ══════════════════════════════════════════════════════
  const vivCols = [
    { label: '#', w: 8 },
    { label: 'Municipio', w: 34 },
    { label: 'Subregión', w: 26 },
    { label: 'Viv.Total', w: 18 },
    { label: 'Rural Total', w: 18 },
    { label: 'R.Colapso', w: 16 },
    { label: 'R.Parcial', w: 16 },
    { label: 'Urb.Total', w: 18 },
    { label: 'U.Colapso', w: 16 },
    { label: 'U.Parcial', w: 16 },
    { label: 'Total Colapsos', w: 20 },
    { label: 'Educativo', w: 16 },
    { label: 'Salud', w: 14 },
    { label: 'Prioridad', w: 19 },
    { label: 'Score', w: 14 },
  ];

  for (let p = 0; p < vivPages; p++) {
    doc.addPage([pageWidth, pageHeight]);
    const partLabel = vivPages > 1 ? ` (Parte ${p + 1} de ${vivPages})` : '';
    drawPageHeaderLandscape(
      doc,
      pageWidth,
      pageHeight,
      currentPage++,
      totalPages,
      `MATRIZ MUNICIPAL DE VIVIENDAS AFECTADAS${partLabel}`
    );

    let tableY = 24;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`MATRIZ DE AFECTACIÓN EN VIVIENDAS POR MUNICIPIO${partLabel}`, 14, tableY);
    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Desglose rural/urbano, colapsos y prioridad — Mostrando municipios ${p * ROWS_PER_PAGE + 1} a ${Math.min((p + 1) * ROWS_PER_PAGE, targetMunicipalities.length)} de ${targetMunicipalities.length} impactados`,
      14,
      tableY + 4
    );
    tableY += 8;

    // Header Row
    doc.setFillColor(15, 23, 42);
    doc.rect(14, tableY, pageWidth - 28, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(255, 255, 255);

    let cx = 14;
    vivCols.forEach(c => {
      doc.text(c.label, cx + c.w / 2, tableY + 4.2, { align: 'center' });
      cx += c.w;
    });
    tableY += 6;

    const pageChunk = targetMunicipalities.slice(p * ROWS_PER_PAGE, (p + 1) * ROWS_PER_PAGE);

    pageChunk.forEach((m, idx) => {
      const globalIdx = p * ROWS_PER_PAGE + idx;
      const even = idx % 2 === 0;
      doc.setFillColor(even ? 248 : 255, even ? 250 : 255, even ? 252 : 255);
      doc.rect(14, tableY, pageWidth - 28, 6, 'F');

      cx = 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(30, 41, 59);

      // Rank
      doc.text(String(globalIdx + 1), cx + vivCols[0].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[0].w;

      // Muni
      doc.text(m.nombre, cx + 2, tableY + 4.2);
      cx += vivCols[1].w;

      // Subregión
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(m.subregion.slice(0, 12), cx + 2, tableY + 4.2);
      cx += vivCols[2].w;

      // Viv.Total
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(m.viviendas.total.toLocaleString('es-CO'), cx + vivCols[3].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[3].w;

      // R.Total
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(String(m.viviendas.rural.total), cx + vivCols[4].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[4].w;

      // R.Colapso
      doc.text(String(m.viviendas.rural.colapsadas), cx + vivCols[5].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[5].w;

      // R.Parcial
      doc.text(String(m.viviendas.rural.parcial), cx + vivCols[6].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[6].w;

      // Urb.Total
      doc.text(String(m.viviendas.urbana.total), cx + vivCols[7].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[7].w;

      // U.Colapso
      doc.text(String(m.viviendas.urbana.colapsadas), cx + vivCols[8].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[8].w;

      // U.Parcial
      doc.text(String(m.viviendas.urbana.parcial), cx + vivCols[9].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[9].w;

      // Colapsos Totales (Highlight red if > 0)
      const hasCol = m.viviendas.totalColapsadas > 0;
      doc.setFont('helvetica', hasCol ? 'bold' : 'normal');
      doc.setTextColor(hasCol ? 185 : 148, hasCol ? 28 : 163, hasCol ? 28 : 184);
      doc.text(String(m.viviendas.totalColapsadas), cx + vivCols[10].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[10].w;

      // Educativo
      const hasEdu = m.infraestructura.educativo > 0;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(hasEdu ? 30 : 148, hasEdu ? 64 : 163, hasEdu ? 175 : 184);
      doc.text(String(m.infraestructura.educativo), cx + vivCols[11].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[11].w;

      // Salud
      const hasSal = m.infraestructura.infraestructuraHospitalaria > 0;
      doc.setTextColor(hasSal ? 185 : 148, hasSal ? 28 : 163, hasSal ? 28 : 184);
      doc.text(String(m.infraestructura.infraestructuraHospitalaria), cx + vivCols[12].w / 2, tableY + 4.2, { align: 'center' });
      cx += vivCols[12].w;

      // Priority Badge
      const pL = m.priorityLevel;
      const badgeW = vivCols[13].w;
      if (pL === 'ALTA') { doc.setFillColor(254, 226, 226); doc.setTextColor(153, 27, 27); }
      else if (pL === 'MEDIA') { doc.setFillColor(254, 243, 199); doc.setTextColor(146, 64, 14); }
      else { doc.setFillColor(220, 252, 231); doc.setTextColor(22, 101, 52); }
      doc.roundedRect(cx + 2, tableY + 1.1, badgeW - 4, 3.8, 0.8, 0.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.text(pL, cx + badgeW / 2, tableY + 3.8, { align: 'center' });
      cx += vivCols[13].w;

      // Score
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(`${m.priorityScore} pts`, cx + vivCols[14].w / 2, tableY + 4.2, { align: 'center' });

      tableY += 6;
    });
  }

  // ══════════════════════════════════════════════════════
  // MATRIZ COMPLETA DE INFRAESTRUCTURA (Multi-página)
  // ══════════════════════════════════════════════════════
  const infraCols = [
    { label: 'Municipio', w: 32 },
    { label: 'Subregión', w: 24 },
    { label: 'Educ.', w: 13 },
    { label: 'Salud', w: 12 },
    { label: 'Vías', w: 12 },
    { label: 'Serv.Públ.', w: 14 },
    { label: 'Religioso', w: 13 },
    { label: 'Alcaldía', w: 13 },
    { label: 'Policía', w: 12 },
    { label: 'Bomberos', w: 13 },
    { label: 'Comercio', w: 13 },
    { label: 'Cultura', w: 12 },
    { label: 'Deportivo', w: 13 },
    { label: 'Mercado', w: 12 },
    { label: 'Cementerio', w: 15 },
    { label: 'TOTAL INFRA', w: 18 },
    { label: 'Prioridad', w: 16 },
  ];

  for (let p = 0; p < infraPages; p++) {
    doc.addPage([pageWidth, pageHeight]);
    const partLabel = infraPages > 1 ? ` (Parte ${p + 1} de ${infraPages})` : '';
    drawPageHeaderLandscape(
      doc,
      pageWidth,
      pageHeight,
      currentPage++,
      totalPages,
      `MATRIZ INTEGRAL DE INFRAESTRUCTURA Y SERVICIOS${partLabel}`
    );

    let tableY = 24;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`MATRIZ DE INFRAESTRUCTURA — 16 CATEGORÍAS POR MUNICIPIO${partLabel}`, 14, tableY);
    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(
      infraList.length > 0
        ? `Afectación en sedes públicas — Mostrando municipios ${p * ROWS_PER_PAGE + 1} a ${Math.min((p + 1) * ROWS_PER_PAGE, infraList.length)} de ${infraList.length} con daños en infraestructura`
        : `No se registran afectaciones en infraestructura en el filtro seleccionado`,
      14,
      tableY + 4
    );
    tableY += 8;

    // Header Row
    doc.setFillColor(15, 23, 42);
    doc.rect(14, tableY, pageWidth - 28, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(255, 255, 255);

    let cx = 14;
    infraCols.forEach(c => {
      doc.text(c.label, cx + c.w / 2, tableY + 4.2, { align: 'center' });
      cx += c.w;
    });
    tableY += 6;

    const pageChunk = infraList.slice(p * ROWS_PER_PAGE, (p + 1) * ROWS_PER_PAGE);

    if (pageChunk.length === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, tableY, pageWidth - 28, 20, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('No hay municipios con daños en infraestructura pública para este filtro.', 20, tableY + 12);
    } else {
      pageChunk.forEach((m, idx) => {
        const even = idx % 2 === 0;
        doc.setFillColor(even ? 248 : 255, even ? 250 : 255, even ? 252 : 255);
        doc.rect(14, tableY, pageWidth - 28, 6, 'F');
        doc.setFontSize(6.2);

        const inf = m.infraestructura;
        const cells: { val: string | number; align: 'left' | 'center'; bold: boolean }[] = [
          { val: m.nombre, align: 'left', bold: true },
          { val: m.subregion.slice(0, 11), align: 'left', bold: false },
          { val: inf.educativo, align: 'center', bold: false },
          { val: inf.infraestructuraHospitalaria, align: 'center', bold: false },
          { val: inf.viasPuentes, align: 'center', bold: false },
          { val: inf.serviciosPublicos, align: 'center', bold: false },
          { val: inf.escenariosReligiosos, align: 'center', bold: false },
          { val: inf.administracionMunicipal, align: 'center', bold: false },
          { val: inf.estacionesDePolicia, align: 'center', bold: false },
          { val: inf.bomberos, align: 'center', bold: false },
          { val: inf.establecimientosComerciales, align: 'center', bold: false },
          { val: inf.casaDeLaCultura, align: 'center', bold: false },
          { val: inf.escenariosDeportivos, align: 'center', bold: false },
          { val: inf.plazaDeMercado || 0, align: 'center', bold: false },
          { val: inf.cementerios || 0, align: 'center', bold: false },
          { val: inf.total, align: 'center', bold: true },
        ];

        cx = 14;
        cells.forEach((cell, ci) => {
          const cw = infraCols[ci].w;
          const txt = typeof cell.val === 'number' ? String(cell.val) : cell.val;
          doc.setFont('helvetica', cell.bold ? 'bold' : 'normal');

          if (cell.bold && ci === cells.length - 1) {
            doc.setTextColor(6, 78, 59); // TOTAL: dark green bold
          } else if (typeof cell.val === 'number' && cell.val === 0) {
            doc.setTextColor(148, 163, 184); // grey for zeros
          } else if (typeof cell.val === 'number' && cell.val > 0) {
            doc.setTextColor(15, 23, 42);
          } else {
            doc.setTextColor(30, 41, 59);
          }

          if (cell.align === 'left') {
            doc.text(txt, cx + 2, tableY + 4.2);
          } else {
            doc.text(txt, cx + cw / 2, tableY + 4.2, { align: 'center' });
          }
          cx += cw;
        });

        // Priority badge
        const pL = m.priorityLevel;
        const badgeW = infraCols[infraCols.length - 1].w;
        if (pL === 'ALTA') { doc.setFillColor(254, 226, 226); doc.setTextColor(153, 27, 27); }
        else if (pL === 'MEDIA') { doc.setFillColor(254, 243, 199); doc.setTextColor(146, 64, 14); }
        else { doc.setFillColor(220, 252, 231); doc.setTextColor(22, 101, 52); }
        doc.roundedRect(cx + 2, tableY + 1.1, badgeW - 4, 3.8, 0.8, 0.8, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.text(pL, cx + badgeW / 2, tableY + 3.8, { align: 'center' });

        tableY += 6;
      });
    }
  }

  // ══════════════════════════════════════════════════════
  // NECESIDADES Y REQUERIMIENTOS TÉCNICOS (Multi-página)
  // ══════════════════════════════════════════════════════
  for (let p = 0; p < needsPages; p++) {
    doc.addPage([pageWidth, pageHeight]);
    const partLabel = needsPages > 1 ? ` (Parte ${p + 1} de ${needsPages})` : '';
    drawPageHeaderLandscape(
      doc,
      pageWidth,
      pageHeight,
      currentPage++,
      totalPages,
      `REQUERIMIENTOS Y SOLICITUDES TÉCNICAS RADICADAS${partLabel}`
    );

    let reqY = 24;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`CENTRO DE REQUERIMIENTOS Y SOLICITUDES DE APOYO TÉCNICO${partLabel}`, 14, reqY);
    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Peticiones formales radicadas por alcaldías ante la Sala de Crisis Departamental', 14, reqY + 4);

    reqY += 10;

    const pageNeeds = needsList.slice(p * CARDS_PER_PAGE, (p + 1) * CARDS_PER_PAGE);

    if (pageNeeds.length === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, reqY, pageWidth - 28, 30, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('No hay requerimientos específicos reportados en el subconjunto de filtros seleccionados.', 20, reqY + 15);
    } else {
      // 2-Column Grid of Need Cards (Landscape: 4 rows x 2 cols = 8 cards)
      const gridColW = (pageWidth - 28 - 6) / 2;
      const cardHeight = 32;

      pageNeeds.forEach((req, idx) => {
        const colIndex = idx % 2;
        const rowIndex = Math.floor(idx / 2);
        const cardX = 14 + colIndex * (gridColW + 6);
        const cardY = reqY + rowIndex * (cardHeight + 4);

        doc.setFillColor(255, 251, 235);
        doc.setDrawColor(253, 211, 77);
        doc.setLineWidth(0.3);
        doc.roundedRect(cardX, cardY, gridColW, cardHeight, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(`${req.municipio.toUpperCase()} — ${req.subregion}`, cardX + 4, cardY + 6);

        doc.setFontSize(6.2);
        doc.setTextColor(180, 83, 9);
        doc.text('[ REQUERIMIENTO PRIORITARIO ]', cardX + gridColW - 4, cardY + 6, { align: 'right' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(51, 65, 85);
        const split = doc.splitTextToSize(`"${req.necesidades}"`, gridColW - 8);
        doc.text(split.slice(0, 4), cardX + 4, cardY + 13);
      });
    }

    // On the last page of needs, draw the Official Signature Block
    if (p === needsPages - 1) {
      const sigY = pageHeight - 30;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.line(14, sigY, pageWidth - 14, sigY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text('GOBERNACIÓN DE ANTIOQUIA', 20, sigY + 8);
      doc.text('DIRECCIÓN DE GESTIÓN DEL RIESGO', 115, sigY + 8);
      doc.text('SALA DE CRISIS & MONITOREO EDAN', 210, sigY + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Secretaría de Gestión Territorial', 20, sigY + 13);
      doc.text('Validación y Coordinación de Emergencias', 115, sigY + 13);
      doc.text('Consolidación y Análisis de Necesidades', 210, sigY + 13);
    }
  }

  const safeFilename = `${reportTitle}_${filters.subregion}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(safeFilename);
}

// ─────────────────────────────────────────────────────────
// MUNICIPAL CONTEXT VECTOR MAP (for Ficha Territorial)
// Displays the entire subregion for territorial context:
// - Target municipality is highlighted with its severity color + bold white outline
// - Neighboring municipalities of the subregion are drawn with subtle slate fill
// - All municipality names in the subregion are labeled clearly
// - No legend needed as this is an individual municipal dossier.
// ─────────────────────────────────────────────────────────
function drawMunicipalContextVectorMap(
  doc: jsPDF,
  municipio: MunicipioData,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const allFeatures = (geoDataRaw as any).features || [];
  const subFeatures = allFeatures.filter(
    (f: any) => f.properties.subregion === municipio.subregion
  );

  const featuresToProject = subFeatures.length > 0 ? subFeatures : allFeatures;

  // Bounding box for the subregion
  let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
  const visitCoord = (coord: [number, number]) => {
    if (coord[0] < minLng) minLng = coord[0];
    if (coord[0] > maxLng) maxLng = coord[0];
    if (coord[1] < minLat) minLat = coord[1];
    if (coord[1] > maxLat) maxLat = coord[1];
  };

  featuresToProject.forEach((feat: any) => {
    const g = feat.geometry;
    if (g.type === 'Polygon') g.coordinates.forEach((r: any) => r.forEach(visitCoord));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach((r: any) => r.forEach(visitCoord)));
  });

  const PAD = 0.05;
  const lngPad = (maxLng - minLng) * PAD;
  const latPad = (maxLat - minLat) * PAD;
  minLng -= lngPad; maxLng += lngPad;
  minLat -= latPad; maxLat += latPad;

  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;
  const centerLat = (minLat + maxLat) / 2;
  const latCos = Math.cos((centerLat * Math.PI) / 180);

  const geoAspect = (lngSpan * latCos) / latSpan;
  const mapDrawH = boxH - 6; // reserve 6mm at top for context banner
  const boxAspect = boxW / mapDrawH;

  let scale: number, offsetX: number, offsetY: number;
  if (geoAspect > boxAspect) {
    scale = boxW / (lngSpan * latCos);
    offsetX = boxX;
    offsetY = boxY + 6 + (mapDrawH - latSpan * scale) / 2;
  } else {
    scale = mapDrawH / latSpan;
    offsetX = boxX + (boxW - lngSpan * latCos * scale) / 2;
    offsetY = boxY + 6;
  }

  const projectX = (lng: number) => offsetX + (lng - minLng) * latCos * scale;
  const projectY = (lat: number) => offsetY + (maxLat - lat) * scale;

  // Subregion Top Banner
  doc.setFillColor(10, 18, 32);
  doc.rect(boxX, boxY, boxW, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(167, 243, 208);
  doc.text(`CONTEXTO TERRITORIAL: SUBREGIÓN ${municipio.subregion}`, boxX + boxW / 2, boxY + 4.2, { align: 'center' });

  // Color for target municipality according to severity
  const pL = municipio.priorityLevel;
  let targetFill: [number, number, number] = [16, 185, 129];
  if (pL === 'ALTA') targetFill = [220, 38, 38];
  else if (pL === 'MEDIA') targetFill = [245, 158, 11];
  else if (!municipio.hasAfectacion) targetFill = [148, 163, 184];

  const drawRing = (
    ring: [number, number][],
    fill: [number, number, number],
    stroke: [number, number, number],
    lineWidth: number
  ) => {
    if (ring.length < 3) return;
    doc.setFillColor(fill[0], fill[1], fill[2]);
    doc.setDrawColor(stroke[0], stroke[1], stroke[2]);
    doc.setLineWidth(lineWidth);

    const startX = projectX(ring[0][0]);
    const startY = projectY(ring[0][1]);
    const lines: [number, number][] = [];
    for (let i = 1; i < ring.length; i++) {
      lines.push([
        projectX(ring[i][0]) - (i === 1 ? startX : projectX(ring[i - 1][0])),
        projectY(ring[i][1]) - (i === 1 ? startY : projectY(ring[i - 1][1])),
      ]);
    }
    lines.push([
      startX - projectX(ring[ring.length - 1][0]),
      startY - projectY(ring[ring.length - 1][1]),
    ]);
    (doc as any).lines(lines, startX, startY, [1, 1], 'FD', true);
  };

  // 1. Draw Neighboring municipalities first
  featuresToProject.forEach((feat: any) => {
    const isTarget =
      feat.properties.canonName === municipio.id ||
      feat.properties.nombre?.toLowerCase() === municipio.nombre.toLowerCase();

    if (!isTarget) {
      const g = feat.geometry;
      const fill: [number, number, number] = [30, 41, 59]; // slate 800
      const stroke: [number, number, number] = [51, 65, 85]; // slate 700
      if (g.type === 'Polygon') g.coordinates.forEach((r: any) => drawRing(r, fill, stroke, 0.15));
      else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach((r: any) => drawRing(r, fill, stroke, 0.15)));
    }
  });

  // 2. Draw Target municipality on top with prominent highlight
  featuresToProject.forEach((feat: any) => {
    const isTarget =
      feat.properties.canonName === municipio.id ||
      feat.properties.nombre?.toLowerCase() === municipio.nombre.toLowerCase();

    if (isTarget) {
      const g = feat.geometry;
      const stroke: [number, number, number] = [255, 255, 255]; // crisp white
      if (g.type === 'Polygon') g.coordinates.forEach((r: any) => drawRing(r, targetFill, stroke, 0.45));
      else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach((r: any) => drawRing(r, targetFill, stroke, 0.45)));
    }
  });

  // 3. Label all municipalities in the subregion
  featuresToProject.forEach((feat: any) => {
    const isTarget =
      feat.properties.canonName === municipio.id ||
      feat.properties.nombre?.toLowerCase() === municipio.nombre.toLowerCase();

    const g = feat.geometry;
    let avgLng = 0, avgLat = 0, n = 0;
    const accum = (r: [number, number][]) => r.forEach(c => { avgLng += c[0]; avgLat += c[1]; n++; });
    if (g.type === 'Polygon') g.coordinates.forEach(accum);
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p: any) => p.forEach(accum));
    if (n === 0) return;

    const cx = projectX(avgLng / n);
    const cy = projectY(avgLat / n);

    if (cx < boxX + 1 || cx > boxX + boxW - 1 || cy < boxY + 7 || cy > boxY + boxH - 1) return;

    const nombre = (feat.properties.nombre || feat.properties.canonName || '').slice(0, 11);

    if (isTarget) {
      // Highlighted target municipality text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.2);
      doc.setTextColor(255, 255, 255);
      doc.text(nombre.toUpperCase(), cx, cy, { align: 'center', baseline: 'middle' });
    } else {
      // Neighboring municipality text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(4.2);
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.text(nombre, cx, cy, { align: 'center', baseline: 'middle' });
    }
  });
}

// ─────────────────────────────────────────────────────────
// MUNICIPAL FICHA PDF (individual)
// ─────────────────────────────────────────────────────────
export function exportMunicipalFichaPDF(m: MunicipioData) {
  const doc = new jsPDF('portrait', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 24, pageWidth, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('FICHA TERRITORIAL EDAN — EXPEDIENTE MUNICIPAL', 14, 9.5);

  doc.setFontSize(8);
  doc.setTextColor(167, 243, 208);
  doc.text('GOBERNACIÓN DE ANTIOQUIA — EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES', 14, 15.5);

  doc.setFontSize(6.8);
  doc.setTextColor(110, 231, 183);
  doc.text(`Corte Oficial: 13 AGO 2026 - 11:25 AM | Generado: ${new Date().toLocaleDateString('es-CO')}`, 14, 21.5);

  let y = 30;

  // Municipal ID Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, y, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(m.nombre.toUpperCase(), 18, y + 7);

  doc.setFontSize(7.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Subregión: ${m.subregion}  |  Nivel de Prioridad: ${m.priorityLevel} (${m.priorityScore} pts)  |  Estado: ${m.hasAfectacion ? 'CON AFECTACIONES REPORTADAS' : 'SIN AFECTACIÓN REPORTADA'}`,
    18, y + 13
  );

  y += 20;

  // ── ENLARGED SUBREGIONAL CONTEXT VECTOR MAP (74 mm x 70 mm) ──
  const munMapW = 74;
  const munMapH = 70;
  const mapBoxX = 14;
  const mapBoxY = y;

  // Dark sleek Map Box Background
  doc.setFillColor(15, 23, 42);
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.3);
  doc.roundedRect(mapBoxX, mapBoxY, munMapW, munMapH, 2, 2, 'FD');

  // Draw the subregional context vector map with labeled municipalities
  drawMunicipalContextVectorMap(doc, m, mapBoxX + 2, mapBoxY + 2, munMapW - 4, munMapH - 4);

  // Map Border
  doc.setFillColor(0, 0, 0, 0);
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.4);
  doc.roundedRect(mapBoxX, mapBoxY, munMapW, munMapH, 2, 2, 'D');

  // ── 4 KPI CARDS TO THE RIGHT OF MAP (2x2 Grid) ──
  const kpiRightX = mapBoxX + munMapW + 5;
  const kpiRightW = pageWidth - 14 - kpiRightX;
  const kCardW = (kpiRightW - 4) / 2;
  const kCardH = (munMapH - 4) / 2;

  // Card 1: Viviendas
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(167, 243, 208);
  doc.setLineWidth(0.3);
  doc.roundedRect(kpiRightX, y, kCardW, kCardH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(22, 101, 52);
  doc.text('VIVIENDAS AFECTADAS', kpiRightX + 4, y + 6);
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(String(m.viviendas.total), kpiRightX + 4, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`Rural: ${m.viviendas.rural.total} | Urbana: ${m.viviendas.urbana.total}`, kpiRightX + 4, y + 22);
  doc.text(`Colapsos: ${m.viviendas.totalColapsadas} | Parcial: ${m.viviendas.totalParcial}`, kpiRightX + 4, y + 27.5);

  // Card 2: Infraestructura
  const kCard2X = kpiRightX + kCardW + 4;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.roundedRect(kCard2X, y, kCardW, kCardH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(29, 78, 216);
  doc.text('INFRAESTRUCTURA', kCard2X + 4, y + 6);
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(String(m.infraestructura.total), kCard2X + 4, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`Educación: ${m.infraestructura.educativo} | Salud: ${m.infraestructura.infraestructuraHospitalaria}`, kCard2X + 4, y + 22);
  doc.text(`Vías: ${m.infraestructura.viasPuentes} | Servicios: ${m.infraestructura.serviciosPublicos}`, kCard2X + 4, y + 27.5);

  // Card 3: Personas y Población
  const row2Y = y + kCardH + 4;
  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(254, 182, 182);
  doc.roundedRect(kpiRightX, row2Y, kCardW, kCardH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(153, 27, 27);
  doc.text('PERSONAS AFECTADAS', kpiRightX + 4, row2Y + 6);
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(String(m.personas.total), kpiRightX + 4, row2Y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`Lesionados: ${m.personas.lesionados} | Fallecidos: ${m.personas.fallecidos}`, kpiRightX + 4, row2Y + 22);
  doc.text(`Mascotas: ${m.mascotas.atendidos} aten. / ${m.mascotas.fallecidos} fall.`, kpiRightX + 4, row2Y + 27.5);

  // Card 4: Prioridad Institucional
  const isPrioAlta = m.priorityLevel === 'ALTA';
  doc.setFillColor(isPrioAlta ? 254 : 255, isPrioAlta ? 243 : 251, isPrioAlta ? 199 : 235);
  doc.setDrawColor(isPrioAlta ? 252 : 253, isPrioAlta ? 211 : 224, isPrioAlta ? 77 : 71);
  doc.roundedRect(kCard2X, row2Y, kCardW, kCardH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(isPrioAlta ? 146 : 22, isPrioAlta ? 64 : 101, isPrioAlta ? 14 : 52);
  doc.text('NIVEL DE PRIORIDAD', kCard2X + 4, row2Y + 6);
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(m.priorityLevel, kCard2X + 4, row2Y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`Score Analítico: ${m.priorityScore} pts`, kCard2X + 4, row2Y + 22);
  doc.text(`Estado: ${m.hasAfectacion ? 'Requiere Atención' : 'Normal'}`, kCard2X + 4, row2Y + 27.5);

  y += munMapH + 6;

  // Helper for content sections
  const drawSection = (title: string, color: [number, number, number], textColor: [number, number, number], contentFn: () => void) => {
    doc.setFillColor(...color);
    doc.setDrawColor(203, 213, 225);
    doc.rect(14, y, pageWidth - 28, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...textColor);
    doc.text(title, 18, y + 4.2);
    y += 8.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    contentFn();
    y += 4;
  };

  // Section 1: Viviendas
  drawSection('1. EVALUACIÓN DETALLADA DE VIVIENDAS', [220, 252, 231], [6, 78, 59], () => {
    doc.text(
      `• Sector Rural: ${m.viviendas.rural.total} viv. (Afectadas: ${m.viviendas.rural.afectadas}, Parcial: ${m.viviendas.rural.parcial}, Colapsadas: ${m.viviendas.rural.colapsadas})`,
      18, y
    );
    doc.text(
      `• Casco Urbano: ${m.viviendas.urbana.total} viv. (Afectadas: ${m.viviendas.urbana.afectadas}, Parcial: ${m.viviendas.urbana.parcial}, Colapsadas: ${m.viviendas.urbana.colapsadas})  |  Colapsos Totales: ${m.viviendas.totalColapsadas}`,
      18, y + 5
    );
    if (m.viviendas.detalle?.ubicacionAveriadas || m.viviendas.detalle?.ubicacionColapsadas) {
      const ubStr = [m.viviendas.detalle?.ubicacionAveriadas, m.viviendas.detalle?.ubicacionColapsadas].filter(Boolean).join(' | ');
      const ubSplit = doc.splitTextToSize(`• Ubicaciones reportadas: ${ubStr}`, pageWidth - 38);
      doc.text(ubSplit, 18, y + 10);
      y += ubSplit.length * 4 + 2;
    } else {
      y += 9;
    }
  });

  // Section 2: Infraestructura
  drawSection('2. INFRAESTRUCTURA PÚBLICA Y SERVICIOS COMPROMETIDOS', [224, 231, 255], [30, 58, 138], () => {
    const infBreak = m.infraestructura;
    doc.text(
      `• Sedes Educativas: ${infBreak.educativo}  |  Salud / Hospitales: ${infBreak.infraestructuraHospitalaria}  |  Vías y Puentes: ${infBreak.viasPuentes}  |  Servicios Públicos: ${infBreak.serviciosPublicos}`,
      18, y
    );
    doc.text(
      `• Escenarios Religiosos: ${infBreak.escenariosReligiosos}  |  Alcaldía: ${infBreak.administracionMunicipal}  |  Seguridad (Policía/Bomberos): ${infBreak.estacionesDePolicia + infBreak.bomberos}  |  Deportivos: ${infBreak.escenariosDeportivos}`,
      18, y + 5
    );
    y += 9;
  });

  // Section 3: Observaciones
  if (m.afectacionesGenerales?.trim()) {
    drawSection('3. OBSERVACIONES Y AFECTACIONES GENERALES DE CAMPO', [241, 245, 249], [30, 41, 59], () => {
      const split = doc.splitTextToSize(m.afectacionesGenerales, pageWidth - 38);
      doc.text(split, 18, y);
      y += split.length * 4;
    });
  }

  // Section 4: Necesidades
  if (m.necesidades?.trim()) {
    drawSection('4. NECESIDADES Y REQUERIMIENTOS PRIORITARIOS RADICADOS', [254, 243, 199], [146, 64, 14], () => {
      doc.setFont('helvetica', 'bold');
      const split = doc.splitTextToSize(m.necesidades, pageWidth - 38);
      doc.text(split, 18, y);
      y += split.length * 4;
    });
  }

  // Footer
  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(148, 163, 184);
  doc.text('Documento oficial generado por la Plataforma Territorial EDAN — Gobernación de Antioquia', 14, 287);
  doc.text('Página 1 de 1', pageWidth - 14, 287, { align: 'right' });

  doc.save(`EDAN_Ficha_${m.nombre.replace(/\s+/g, '_')}.pdf`);
}
