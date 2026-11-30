// ==============================================================================
// SERVICIO DE EXPORTACIÓN A EXCEL (.XLSX) CON ESQUELETO CHECK.XLS + ESTILOS
// Utiliza ExcelJS para aplicar rellenos naranjas, bordes, fuentes ampliadas
// e incrustación real de la firma digital del operador en la planilla.
// ==============================================================================

import type ExcelJS from 'exceljs';
import { Machine, WorkOrder, Part } from '../types/gmao';
import { CompanyShiftChecklistSubmission } from '../types/companyChecklist';
import { COMPANY_CHECKLIST_23_ITEMS } from '../data/companyChecklistMaster';

async function getExcelJS() {
  const mod: any = await import('exceljs');
  return mod.default || mod;
}

export interface SrtExportRecord {
  date: string;
  machineCode: string;
  operatorName: string;
  operatorDni: string;
  shift: string;
  initialHours: number;
  finalHours: number;
  stage1Auth: string;
  stage2PreOp: string;
  lotoStatus: string;
  lotoReason?: string;
  signed: string;
}

const ORANGE_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFF9800' }
};

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF0F172A' }
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF94A3B8' } },
  left: { style: 'thin', color: { argb: 'FF94A3B8' } },
  bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
  right: { style: 'thin', color: { argb: 'FF94A3B8' } }
};

function normalizeOpt(val?: string): string {
  return (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function triggerBrowserDownload(buffer: ArrayBuffer, fileName: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function populateCheckSkeletonSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  submission?: CompanyShiftChecklistSubmission
) {
  const ws = workbook.addWorksheet(sheetName);

  // Anchos de columna fieles al esqueleto Check.xls (A..J)
  ws.columns = [
    { width: 4 },   // A
    { width: 6 },   // B (N°)
    { width: 48 },  // C (Punto de Control / Observaciones)
    { width: 15 },  // D (Opción 1)
    { width: 15 },  // E (Opción 2 / Etiquetas)
    { width: 16 },  // F (Opción 3 / Aclaración F33)
    { width: 18 },  // G (Opción 4 / Firma G34 / Valores)
    { width: 16 },  // H (Opción 5)
    { width: 12 },  // I (Turnos ref)
    { width: 14 }   // J (Operadores ref)
  ];

  // Fila 2: Título principal
  ws.mergeCells('B2:H2');
  const titleCell = ws.getCell('B2');
  titleCell.value = submission?.clientName
    ? `Mantenimiento Periodico de Autoelevadores — ${submission.clientName}`
    : 'Mantenimiento Periodico de Autoelevadores';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(2).height = 24;

  // Fila 4: Turno
  ws.getCell('F4').value = 'Turno:';
  ws.getCell('F4').font = { bold: true };
  ws.getCell('G4').value = submission?.shift || '';
  ws.getCell('G4').font = { bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('G4').border = THIN_BORDER;

  // Fila 5: Equipo y Fecha
  ws.getCell('C5').value = submission?.machineCode || 'AUTOELEVADOR';
  ws.getCell('C5').font = { size: 12, bold: true };
  ws.getCell('F5').value = 'Fecha:';
  ws.getCell('F5').font = { bold: true };
  ws.getCell('G5').value = submission?.date || '';
  ws.getCell('G5').font = { bold: true };
  ws.getCell('G5').border = THIN_BORDER;

  // Fila 6: Operador
  ws.getCell('F6').value = 'Operador:';
  ws.getCell('F6').font = { bold: true };
  ws.getCell('G6').value = submission?.operatorName || '';
  ws.getCell('G6').font = { bold: true };
  ws.getCell('G6').border = THIN_BORDER;

  // Fila 8: Instrucción oficial
  ws.getCell('C8').value = 'Marca con color naranja lo que corresponda';
  ws.getCell('C8').font = { italic: true, bold: true, color: { argb: 'FFC2410C' } };

  // Referencia de turnos en I16:J19 (como en Check.xls)
  ws.getCell('I16').value = '04 A 14';
  ws.getCell('I17').value = '06 A 14';
  ws.getCell('I18').value = '14 A 22';
  ws.getCell('I19').value = '22 A 06';

  // Filas 10 a 32: Los 23 puntos de control técnico
  // Nota: para mantener F33, G34 y C38 alineados con la solicitud del usuario,
  // los 23 ítems se renderizan en las filas 10 a 32.
  COMPANY_CHECKLIST_23_ITEMS.forEach((item, idx) => {
    const r = 10 + idx; // 10 .. 32
    const row = ws.getRow(r);
    row.height = 20;

    const answer = submission?.items.find(i => i.itemId === item.id);
    const selectedVal = answer?.selectedValue || (submission ? item.recommendedValue : '');
    const normSelected = normalizeOpt(selectedVal);

    const numCell = ws.getCell(r, 2);
    numCell.value = item.id;
    numCell.alignment = { horizontal: 'center', vertical: 'middle' };
    numCell.border = THIN_BORDER;

    const titleItemCell = ws.getCell(r, 3);
    titleItemCell.value = item.title;
    titleItemCell.alignment = { vertical: 'middle', wrapText: true };
    titleItemCell.border = THIN_BORDER;

    const opts = item.options || [];
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      const cell = ws.getCell(r, 4 + cIdx); // D..H
      const optLabel = opts[cIdx] || '';
      cell.value = optLabel;
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BORDER;

      if (optLabel && normSelected && normalizeOpt(optLabel) === normSelected) {
        cell.fill = ORANGE_FILL;
        cell.font = { bold: true, color: { argb: 'FF0F172A' } };
      }
    }
  });

  // Fila 33: Aclaración ampliada en F33 (según solicitud: "Que se agrande la declaración en la celda F33")
  ws.getRow(33).height = 28;
  ws.getCell('E33').value = 'Aclaracion:';
  ws.getCell('E33').font = { bold: true };
  ws.getCell('E33').alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells('F33:H33');
  const clarifCell = ws.getCell('F33');
  clarifCell.value = submission?.clarificationName || submission?.operatorName || '';
  clarifCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  clarifCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  clarifCell.border = THIN_BORDER;

  // Fila 34-35: Horómetro + Firma del Operador con imagen incrustada en G34
  ws.getRow(34).height = 46;
  ws.getRow(35).height = 24;

  ws.getCell('C34').value = 'Horometro';
  ws.getCell('C34').font = { bold: true };
  ws.getCell('C34').alignment = { vertical: 'middle' };

  ws.getCell('D34').value = submission ? `Inicial: ${submission.initialHours}` : 'Inicial:';
  ws.getCell('D34').border = THIN_BORDER;
  ws.getCell('D34').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('E34').value = submission ? `Final: ${submission.finalHours}` : 'Final:';
  ws.getCell('E34').border = THIN_BORDER;
  ws.getCell('E34').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('F34').value = 'Firma Operador:';
  ws.getCell('F34').font = { bold: true };
  ws.getCell('F34').alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells('G34:H34');
  const sigBoxCell = ws.getCell('G34');
  sigBoxCell.border = THIN_BORDER;
  sigBoxCell.alignment = { vertical: 'middle', horizontal: 'center' };

  if (submission?.signatureDataUrl && submission.signatureDataUrl.startsWith('data:image')) {
    try {
      const base64Data = submission.signatureDataUrl.split(',')[1];
      const ext = submission.signatureDataUrl.includes('image/jpeg') ? 'jpeg' : 'png';
      const imageId = workbook.addImage({
        base64: base64Data,
        extension: ext
      });
      // Col 6 = G (0-indexed), Row 33 = Fila 34 (0-indexed)
      ws.addImage(imageId, {
        tl: { col: 6.1, row: 33.1 },
        ext: { width: 165, height: 52 }
      });
    } catch {
      sigBoxCell.value = 'FIRMA DIGITAL REGISTRADA';
    }
  } else if (submission) {
    sigBoxCell.value = 'FIRMA DIGITAL REGISTRADA';
    sigBoxCell.font = { bold: true, size: 10, color: { argb: 'FF047857' } };
  }

  // Fila 36: Agregado de combustible
  ws.getRow(36).height = 22;
  ws.getCell('C36').value = 'Agregado de Combustible:';
  ws.getCell('C36').font = { bold: true };
  ws.getCell('D36').value = submission ? `${submission.fuelAddedLiters || 0} Lts` : '';
  ws.getCell('D36').border = THIN_BORDER;

  // Fila 38 en adelante: Observaciones / Declaraciones a partir de C38
  ws.getRow(38).height = 26;
  ws.getRow(39).height = 26;
  ws.getRow(40).height = 26;
  ws.mergeCells('C38:H40');
  const obsCell = ws.getCell('C38');
  const faultsText =
    submission?.hasCriticalFaults && submission.criticalFaultsSummary?.length
      ? `\nDESVÍOS CRÍTICOS / LOTO: ${submission.criticalFaultsSummary.join(' | ')}`
      : '';
  obsCell.value = `OBSERVACIONES: ${submission?.observations || 'Sin novedades operativas.'}${faultsText}`;
  obsCell.font = { name: 'Calibri', size: 11, bold: false, color: { argb: 'FF0F172A' } };
  obsCell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
  obsCell.border = THIN_BORDER;
}

export class ExcelExportService {
  /**
   * Exporta la planilla oficial individual de turno en el formato Check.xls con naranja y firma
   */
  public static async exportCompanyShiftChecklistToExcel(submission: CompanyShiftChecklistSubmission) {
    const ExcelJS = await getExcelJS();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ForkLift GMAO & SRT 960';
    workbook.created = new Date();

    populateCheckSkeletonSheet(workbook, 'Planilla Turno', submission);

    const buffer = await workbook.xlsx.writeBuffer();
    const safeCode = submission.machineCode.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `Checklist_${safeCode}_${submission.date.replace(/\//g, '-')}.xlsx`;
    triggerBrowserDownload(buffer, fileName);
  }

  /**
   * Exporta el reporte completo multi-hoja empezando por el esqueleto Check.xls relleno
   */
  public static async exportFullGmaoReport(
    machines: Machine[],
    workOrders: WorkOrder[],
    parts: Part[],
    companySubmissions: CompanyShiftChecklistSubmission[] = [],
    customChecklists?: SrtExportRecord[]
  ) {
    const ExcelJS = await getExcelJS();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ForkLift GMAO & SRT 960';
    workbook.created = new Date();

    // HOJA 1: Esqueleto Check.xls relleno con el último parte (o plantilla lista)
    const latestSubmission = companySubmissions[0];
    populateCheckSkeletonSheet(workbook, 'Planilla Check.xls', latestSubmission);

    // HOJA 2: Inventario de Flota
    const fleetSheet = workbook.addWorksheet('Flota Autoelevadores');
    fleetSheet.columns = [
      { header: 'Código Interno', key: 'code', width: 16 },
      { header: 'Cliente / Planta', key: 'client', width: 28 },
      { header: 'Marca', key: 'brand', width: 14 },
      { header: 'Modelo', key: 'model', width: 18 },
      { header: 'N° Serie', key: 'serial', width: 22 },
      { header: 'Tracción', key: 'fuel', width: 16 },
      { header: 'Estado', key: 'status', width: 16 },
      { header: 'Horómetro (hs)', key: 'hours', width: 16 }
    ];
    fleetSheet.getRow(1).eachCell((c: any) => {
      c.fill = HEADER_FILL;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    });
    machines.forEach(m => {
      fleetSheet.addRow({
        code: m.internalCode,
        client: m.client?.name || 'Planta Activa',
        brand: m.brand,
        model: m.model,
        serial: m.serialNumber,
        fuel: m.type,
        status: m.status,
        hours: Number(m.currentHours).toFixed(1)
      });
    });

    // HOJA 3: Historial de Planillas de Turno (23 Puntos)
    const histSheet = workbook.addWorksheet('Historial Planillas');
    histSheet.columns = [
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Turno', key: 'shift', width: 12 },
      { header: 'Equipo', key: 'machine', width: 16 },
      { header: 'Operador', key: 'operator', width: 22 },
      { header: 'H. Inicial', key: 'initH', width: 12 },
      { header: 'H. Final', key: 'finalH', width: 12 },
      { header: 'Combustible (L)', key: 'fuel', width: 15 },
      { header: 'Desvíos Críticos', key: 'faults', width: 32 },
      { header: 'Observaciones', key: 'obs', width: 42 }
    ];
    histSheet.getRow(1).eachCell((c: any) => {
      c.fill = HEADER_FILL;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    });
    companySubmissions.forEach(s => {
      histSheet.addRow({
        date: s.date,
        shift: s.shift,
        machine: s.machineCode,
        operator: s.operatorName,
        initH: s.initialHours,
        finalH: s.finalHours,
        fuel: s.fuelAddedLiters || 0,
        faults: s.hasCriticalFaults ? (s.criticalFaultsSummary || []).join(' | ') : 'Sin desvíos',
        obs: s.observations || ''
      });
    });

    // HOJA 4: Órdenes de Trabajo
    const otSheet = workbook.addWorksheet('Órdenes de Trabajo');
    otSheet.columns = [
      { header: 'N° OT', key: 'num', width: 10 },
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Equipo', key: 'machine', width: 16 },
      { header: 'Tipo', key: 'type', width: 14 },
      { header: 'Prioridad', key: 'prio', width: 18 },
      { header: 'Estado', key: 'status', width: 14 },
      { header: 'Descripción', key: 'desc', width: 42 }
    ];
    otSheet.getRow(1).eachCell((c: any) => {
      c.fill = HEADER_FILL;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    });
    workOrders.forEach(wo => {
      otSheet.addRow({
        num: `#${wo.otNumber}`,
        date: new Date(wo.createdAt).toLocaleDateString('es-AR'),
        machine: wo.machine?.internalCode || wo.machineId,
        type: wo.type,
        prio: wo.priority,
        status: wo.status,
        desc: wo.reportedIssue || wo.rootCause || ''
      });
    });

    // HOJA 5: Stock de Repuestos
    const partsSheet = workbook.addWorksheet('Stock Repuestos');
    partsSheet.columns = [
      { header: 'SKU', key: 'sku', width: 16 },
      { header: 'Descripción', key: 'name', width: 38 },
      { header: 'Stock', key: 'stock', width: 12 },
      { header: 'Mínimo', key: 'min', width: 12 },
      { header: 'Ubicación', key: 'loc', width: 22 }
    ];
    partsSheet.getRow(1).eachCell((c: any) => {
      c.fill = HEADER_FILL;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    });
    parts.forEach(p => {
      partsSheet.addRow({
        sku: p.sku,
        name: p.name,
        stock: p.stockQuantity,
        min: p.minStockAlert,
        loc: p.location || 'Depósito'
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `GMAO_Autoelevadores_Planilla_${new Date().toISOString().slice(0, 10)}.xlsx`;
    triggerBrowserDownload(buffer, fileName);
  }
}
