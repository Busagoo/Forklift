// ==============================================================================
// MODAL DE ACTA OFICIAL IMPRIMIBLE: RES. SRT 960/15 & CHECK.XLS (23 PUNTOS)
// Genera el documento legal de cumplimiento para inspecciones de SRT, ART y
// auditorías de Higiene y Seguridad. Optimizado para impresión física o PDF.
// ==============================================================================

import React, { useRef } from 'react';
import { CompanyShiftChecklistSubmission } from '../../types/companyChecklist';
import { Company, Machine } from '../../types/gmao';
import { 
  Printer, 
  X, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar, 
  Clock, 
  Fuel, 
  Truck, 
  FileCheck,
  Building,
  Image as ImageIcon
} from 'lucide-react';

interface ForkliftChecklistOfficialSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  submission: CompanyShiftChecklistSubmission | null;
  company?: Company | null;
  machine?: Machine | null;
}

export const ForkliftChecklistOfficialSheetModal: React.FC<ForkliftChecklistOfficialSheetModalProps> = ({
  isOpen,
  onClose,
  submission,
  company,
  machine
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !submission) return null;

  const handlePrint = () => {
    window.print();
  };

  const defectItems = submission.items.filter(item => !item.isConforme);
  const itemsWithPhotos = submission.items.filter(item => item.photoUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto">
        
        {/* Barra superior de controles (oculta al imprimir) */}
        <div className="print:hidden flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Acta Oficial de Inspección Pre-Operacional
              </h2>
              <p className="text-[11px] text-slate-400">
                Planilla Legal bajo Res. SRT 960/2015 & IRAM 8411 / 8412-1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-md shadow-amber-500/20 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Exportar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CONTENIDO DEL ACTA IMPRIMIBLE */}
        <div 
          ref={printAreaRef}
          className="p-6 sm:p-8 overflow-y-auto bg-white text-slate-900 space-y-6 print:p-0 print:m-0 print:w-full print:text-black font-sans"
        >
          {/* CABECERA CORPORATIVA Y LEGAL */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-xs print:bg-black">
                    <Building className="w-4 h-4" />
                  </div>
                  <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-900 print:text-black">
                    {company?.name || submission.clientName || 'EMPRESA INDUSTRIAL'}
                  </h1>
                </div>
                <div className="text-xs text-slate-600 print:text-slate-800 space-y-0.5">
                  <p><span className="font-semibold">CUIT:</span> {company?.cuit || '30-XXXXXXXX-X'} | <span className="font-semibold">Dirección:</span> {company?.address || 'Planta Operativa Central'}</p>
                  <p><span className="font-semibold">Contacto:</span> {company?.contactEmail || 'mantenimiento@empresa.com'}</p>
                </div>
              </div>

              <div className="text-right border-l-2 border-slate-200 pl-4 space-y-1">
                <span className="inline-block px-2.5 py-0.5 bg-slate-100 text-slate-800 border border-slate-300 rounded font-mono text-[11px] font-bold">
                  REGISTRO Nº {submission.id.substring(0, 10).toUpperCase()}
                </span>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                  Res. SRT 960/2015 Art. 13
                </p>
                <p className="text-[10px] text-slate-500">
                  {new Date(submission.submittedAt).toLocaleDateString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>

            <div className="mt-3 bg-slate-100 print:bg-slate-50 border border-slate-300 p-2 text-center rounded">
              <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                PLANILLA DE MANTENIMIENTO PERIÓDICO Y CHECKLIST PRE-OPERACIONAL DE TURNO
              </h2>
            </div>
          </div>

          {/* DATOS DE LA UNIDAD, TURNO Y HORÓMETROS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 print:bg-white border border-slate-300 p-3 rounded-lg text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Autoelevador</span>
              <span className="font-black text-slate-900 text-sm">{submission.machineCode}</span>
              <span className="text-[10px] text-slate-600 block">{machine?.brand} {machine?.model}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Turno</span>
              <span className="font-bold text-slate-900">{submission.shift}</span>
              <span className="text-[10px] text-slate-600 block">Fecha: {submission.date}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Horómetros (hs)</span>
              <span className="font-bold text-slate-900 font-mono">
                {submission.initialHours.toFixed(1)} ➔ {submission.finalHours.toFixed(1)}
              </span>
              <span className="text-[10px] text-slate-600 block font-semibold">
                Uso: +{submission.hoursWorked.toFixed(1)} hs
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Combustible / GLP</span>
              <span className="font-bold text-slate-900">
                {submission.fuelAddedLiters ? `${submission.fuelAddedLiters} Lts / Tubo` : 'Sin recarga'}
              </span>
              <span className="text-[10px] text-slate-600 block">
                Estado: {submission.hasCriticalFaults ? '🚨 LOTO BLOQUEADO' : '✓ CONFORME'}
              </span>
            </div>
          </div>

          {/* LISTA DE LOS 23 PUNTOS TÉCNICOS (TARJETAS EN MÓVIL / TABLA EN IMPRESIÓN Y DESKTOP) */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2 flex items-center justify-between">
              <span>Verificación de los 23 Puntos Operativos</span>
              <span className="text-[10px] font-normal text-slate-600">
                {submission.items.length} puntos evaluados
              </span>
            </h3>

            {/* Tarjetas sin scroll horizontal para pantalla móvil */}
            <div className="sm:hidden print:hidden space-y-2">
              {submission.items.map((item) => (
                <div
                  key={item.itemId}
                  className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                    !item.isConforme ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      #{item.itemId} · {item.title}
                    </span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold flex-shrink-0 ${
                      item.isConforme ? 'bg-emerald-100 text-emerald-800' : 'bg-red-200 text-red-900'
                    }`}>
                      {item.selectedValue}
                    </span>
                  </div>
                  {(item.observation || !item.isConforme) && (
                    <div className="text-[11px] text-slate-600">
                      {item.observation || 'Falla técnica'}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden sm:block print:block border border-slate-300 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 print:bg-slate-200 border-b border-slate-300 font-bold text-slate-800 text-[10px] uppercase">
                    <th className="py-1.5 px-2 w-10 text-center">Nº</th>
                    <th className="py-1.5 px-2">Punto de Inspección Técnica</th>
                    <th className="py-1.5 px-2 w-32 text-center">Estado Registrado</th>
                    <th className="py-1.5 px-2 w-28 text-center">Conformidad</th>
                    <th className="py-1.5 px-2">Observaciones de Falla</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[11px]">
                  {submission.items.map((item) => (
                    <tr 
                      key={item.itemId}
                      className={!item.isConforme ? 'bg-red-50 font-semibold' : ''}
                    >
                      <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                        {item.itemId}
                      </td>
                      <td className="py-1.5 px-2 text-slate-900">
                        {item.title}
                      </td>
                      <td className="py-1.5 px-2 text-center font-mono">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          item.isConforme 
                            ? 'bg-slate-100 text-slate-800' 
                            : 'bg-red-200 text-red-900 font-black'
                        }`}>
                          {item.selectedValue}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold ${
                          item.isConforme
                            ? 'text-emerald-700'
                            : 'text-red-700 underline'
                        }`}>
                          {item.isConforme ? 'CONFORME' : 'NO CONFORME'}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-slate-600">
                        {item.observation || (item.isConforme ? '-' : 'Falla técnica')}
                        {item.photoUrl && (
                          <span className="ml-2 inline-flex items-center gap-0.5 text-[9px] text-indigo-700 bg-indigo-50 px-1 rounded">
                            <ImageIcon className="w-2.5 h-2.5" /> Foto adjunta
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* EVIDENCIAS FOTOGRÁFICAS DE DEFECTOS (SI HUBIERA) */}
          {itemsWithPhotos.length > 0 && (
            <div className="space-y-2 page-break-inside-avoid">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>Registro Fotográfico de Anomalías Detectadas</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {itemsWithPhotos.map((item) => (
                  <div 
                    key={item.itemId}
                    className="border border-slate-300 rounded-lg p-2 bg-slate-50 space-y-1.5"
                  >
                    <div className="aspect-video w-full bg-slate-200 rounded overflow-hidden flex items-center justify-center">
                      <img 
                        src={item.photoUrl} 
                        alt={`Evidencia punto ${item.itemId}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[10px]">
                      <span className="font-bold text-slate-900 block">Pto. {item.itemId}: {item.title}</span>
                      <span className="text-red-700 font-semibold">{item.selectedValue}</span>
                      {item.observation && <p className="text-slate-600 italic mt-0.5">{item.observation}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* OBSERVACIONES Y ESTADO DE LOTO */}
          <div className="border border-slate-300 p-3 rounded-lg bg-slate-50 text-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Novedades y Observaciones del Turno</span>
            <p className="text-slate-800 italic">
              {submission.observations || 'Sin novedades operativas informadas por el operador.'}
            </p>
            {submission.hasCriticalFaults && (
              <div className="mt-2 p-2 bg-red-100 border border-red-300 rounded text-red-900 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>ATENCIÓN: Unidad Inmovilizada por Tarjeta "Fuera de Servicio" (Res. SRT 960/15). Se generó la OT de Auxilio Mecánico correspondiente.</span>
              </div>
            )}
          </div>

          {/* FIRMAS LEGALES DE CONFORMIDAD */}
          <div className="grid grid-cols-2 gap-8 pt-4 border-t-2 border-slate-300 page-break-inside-avoid">
            {/* Firma del Operador */}
            <div className="space-y-2 text-center">
              <div className="h-20 border border-dashed border-slate-300 rounded bg-slate-50 flex items-center justify-center p-1">
                {submission.signatureDataUrl ? (
                  <img 
                    src={submission.signatureDataUrl} 
                    alt="Firma Operador" 
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-slate-400 italic">Firma Digital Registrada</span>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 uppercase">
                  {submission.clarificationName || submission.operatorName}
                </p>
                <p className="text-[10px] text-slate-600">
                  Operador Habilitado Res. SRT 960/15
                </p>
                <p className="text-[9px] text-slate-500 font-mono">
                  DNI: {submission.operatorDni || 'Reg. de Planta'} | Credencial Vigente
                </p>
              </div>
            </div>

            {/* Firma del Jefe de Turno / Seguridad */}
            <div className="space-y-2 text-center">
              <div className="h-20 border border-dashed border-slate-300 rounded bg-slate-50 flex items-center justify-center p-1">
                <span className="text-[10px] text-slate-400 italic">Sello y Firma Jefe de Turno / Higiene y Seguridad</span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 uppercase">
                  Supervisión Operativa
                </p>
                <p className="text-[10px] text-slate-600">
                  Responsable de Planta / Taller
                </p>
                <p className="text-[9px] text-slate-500">
                  Conforme Ley 19.587 / Dec. 351/79
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
