// ==============================================================================
// MODAL DE HISTORIAL Y AUDITORÍA DE CHECKLISTS MULTI-EMPRESA
// Permite a jefes de turno, coordinadores de taller y personal de seguridad
// auditar planillas históricas, inspeccionar fotos de fallas y emitir actas.
// ==============================================================================

import React, { useState, useMemo } from 'react';
import { CompanyShiftChecklistSubmission, CompanyChecklistItemAnswer } from '../../types/companyChecklist';
import { Company, Machine } from '../../types/gmao';
import { ForkliftChecklistOfficialSheetModal } from './ForkliftChecklistOfficialSheetModal';
import { 
  History, 
  Search, 
  Filter, 
  X, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Printer, 
  Eye, 
  Image as ImageIcon, 
  Truck, 
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { ExcelExportService } from '../../services/excelExportService';

interface CompanyChecklistHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  submissions: CompanyShiftChecklistSubmission[];
  machines: Machine[];
  company?: Company | null;
}

export const CompanyChecklistHistoryModal: React.FC<CompanyChecklistHistoryModalProps> = ({
  isOpen,
  onClose,
  submissions,
  machines,
  company
}) => {
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMachineFilter, setSelectedMachineFilter] = useState('TODAS');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState('TODOS');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'TODOS' | 'SOLO_LOTO' | 'SOLO_CONFORME'>('TODOS');

  // Detalle expandido
  const [selectedSubmissionForDetail, setSelectedSubmissionForDetail] = useState<CompanyShiftChecklistSubmission | null>(null);
  
  // Acta oficial para imprimir
  const [submissionForPrint, setSubmissionForPrint] = useState<CompanyShiftChecklistSubmission | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Foto ampliada en zoom modal
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null);

  // Filtrado de planillas
  const filteredSubmissions = useMemo(() => {
    return submissions.filter(sub => {
      // Filtro de búsqueda por texto
      const matchesSearch = 
        sub.machineCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.operatorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sub.observations && sub.observations.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      // Filtro por autoelevador
      if (selectedMachineFilter !== 'TODAS' && sub.machineId !== selectedMachineFilter && sub.machineCode !== selectedMachineFilter) {
        return false;
      }

      // Filtro por turno
      if (selectedShiftFilter !== 'TODOS' && sub.shift !== selectedShiftFilter) {
        return false;
      }

      // Filtro por estado LOTO / Conforme
      if (selectedStatusFilter === 'SOLO_LOTO' && !sub.hasCriticalFaults) return false;
      if (selectedStatusFilter === 'SOLO_CONFORME' && sub.hasCriticalFaults) return false;

      return true;
    });
  }, [submissions, searchTerm, selectedMachineFilter, selectedShiftFilter, selectedStatusFilter]);

  if (!isOpen) return null;

  const handleOpenPrintModal = (sub: CompanyShiftChecklistSubmission) => {
    setSubmissionForPrint(sub);
    setIsPrintModalOpen(true);
  };

  const handleExportFilteredExcel = () => {
    ExcelExportService.exportFullGmaoReport(machines, [], [], filteredSubmissions);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-hidden">
        <div className="relative w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto">
          
          {/* CABECERA DEL MODAL */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                <History className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-white">
                    Historial de Inspecciones & Auditoría
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                    {company?.name || 'Empresa Activa'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {filteredSubmissions.length} de {submissions.length} planillas registradas (Check.xls & SRT 960)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportFilteredExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all"
                title="Exportar planillas filtradas a Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Exportar Excel</span>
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

          {/* BARRA DE FILTROS AVANZADOS */}
          <div className="p-4 bg-slate-950/60 border-b border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Buscador de texto */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por equipo, operador, nota..."
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-xs"
              />
            </div>

            {/* Filtro por Máquina */}
            <div>
              <select
                value={selectedMachineFilter}
                onChange={(e) => setSelectedMachineFilter(e.target.value)}
                className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 text-xs font-medium"
              >
                <option value="TODAS">Todos los Autoelevadores</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.internalCode} ({m.brand})
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro por Turno */}
            <div>
              <select
                value={selectedShiftFilter}
                onChange={(e) => setSelectedShiftFilter(e.target.value)}
                className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 text-xs font-medium"
              >
                <option value="TODOS">Todos los Turnos</option>
                <option value="06 A 14">Turno Mañana (06 a 14)</option>
                <option value="14 A 22">Turno Tarde (14 a 22)</option>
                <option value="22 A 06">Turno Noche (22 a 06)</option>
              </select>
            </div>

            {/* Filtro por Estado LOTO */}
            <div>
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
                className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 text-xs font-medium"
              >
                <option value="TODOS">Todos los Estados</option>
                <option value="SOLO_LOTO">🚨 Solo Inmovilizados LOTO</option>
                <option value="SOLO_CONFORME">✓ Solo Conformes / Operativos</option>
              </select>
            </div>
          </div>

          {/* CUERPO: LISTA DE PLANILLAS O VISTA DIVIDIDA */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
            {filteredSubmissions.length === 0 ? (
              <div className="py-16 text-center text-slate-500 space-y-2">
                <Truck className="w-10 h-10 mx-auto text-slate-600 mb-2 opacity-50" />
                <p className="font-semibold text-sm">No se encontraron inspecciones con los filtros aplicados</p>
                <p className="text-xs">Pruebe modificando los términos de búsqueda o los filtros de turno/estado.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {filteredSubmissions.map((sub) => {
                  const defectCount = sub.items.filter(i => !i.isConforme).length;
                  const photoCount = sub.items.filter(i => i.photoUrl).length;
                  const isExpanded = selectedSubmissionForDetail?.id === sub.id;

                  return (
                    <div
                      key={sub.id}
                      className={`border rounded-2xl p-4 transition-all ${
                        sub.hasCriticalFaults
                          ? 'bg-red-950/20 border-red-900/50 hover:border-red-700/80'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {/* Info Principal */}
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            sub.hasCriticalFaults
                              ? 'bg-red-900/50 text-red-400 border border-red-700'
                              : 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                          }`}>
                            {sub.hasCriticalFaults ? (
                              <AlertTriangle className="w-5 h-5 text-red-400" />
                            ) : (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-white text-sm">
                                {sub.machineCode}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 font-mono">
                                Turno: {sub.shift}
                              </span>
                              <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {sub.date}
                              </span>
                              {sub.hasCriticalFaults ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white uppercase tracking-wider animate-pulse">
                                  🚨 BLOQUEO LOTO
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                                  ✓ Conforme
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                              <span className="flex items-center gap-1 text-slate-300">
                                <UserIcon className="w-3 h-3 text-slate-400" />
                                Operador: <strong className="text-white">{sub.operatorName}</strong>
                              </span>
                              <span className="font-mono text-[11px]">
                                Horómetro: {sub.initialHours.toFixed(1)} ➔ {sub.finalHours.toFixed(1)} (+{sub.hoursWorked.toFixed(1)}h)
                              </span>
                              {photoCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded-full border border-indigo-800 text-[10px] font-bold">
                                  <ImageIcon className="w-3 h-3" /> {photoCount} foto(s)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Botones de Acción */}
                        <div className="flex items-center gap-2 self-end md:self-center">
                          <button
                            type="button"
                            onClick={() => setSelectedSubmissionForDetail(isExpanded ? null : sub)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-400" />
                            <span>{isExpanded ? 'Ocultar' : 'Ver Detalle'}</span>
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenPrintModal(sub)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all flex items-center gap-1"
                            title="Abrir e imprimir acta legal oficial para inspección"
                          >
                            <Printer className="w-3.5 h-3.5 text-amber-400" />
                            <span>Acta Oficial</span>
                          </button>
                        </div>
                      </div>

                      {/* DETALLE EXPANDIDO DE LA PLANILLA */}
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-slate-800 space-y-4">
                          {/* Resumen de Observaciones / Fallas */}
                          {sub.observations && (
                            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs">
                              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                                Observaciones cargadas por el operador:
                              </span>
                              <p className="text-slate-200 italic">{sub.observations}</p>
                            </div>
                          )}

                          {/* Fallas Críticas Detectadas */}
                          {defectCount > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                                <AlertTriangle className="w-4 h-4" />
                                Puntos No Conformes ({defectCount}):
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {sub.items.filter(i => !i.isConforme).map(item => (
                                  <div 
                                    key={item.itemId}
                                    className="p-3 bg-red-950/40 border border-red-800/60 rounded-xl text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-white">Pto. {item.itemId}: {item.title}</span>
                                      <span className="px-1.5 py-0.5 rounded bg-red-800 text-white font-mono text-[10px] font-bold">
                                        {item.selectedValue}
                                      </span>
                                    </div>
                                    {item.observation && (
                                      <p className="text-red-200 text-[11px]">{item.observation}</p>
                                    )}
                                    {item.photoUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setZoomedPhoto({ url: item.photoUrl!, title: `Pto. ${item.itemId}: ${item.title}` })}
                                        className="mt-1 inline-flex items-center gap-1 text-[10px] text-amber-400 underline font-semibold"
                                      >
                                        <ImageIcon className="w-3 h-3" /> Ver fotografía de evidencia
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Galería de Fotos del Turno */}
                          {photoCount > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <ImageIcon className="w-4 h-4 text-indigo-400" />
                                Galería Fotográfica de Defectos:
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {sub.items.filter(i => i.photoUrl).map(item => (
                                  <div 
                                    key={item.itemId}
                                    onClick={() => setZoomedPhoto({ url: item.photoUrl!, title: `Pto. ${item.itemId}: ${item.title}` })}
                                    className="group relative aspect-video bg-slate-900 border border-slate-700 rounded-xl overflow-hidden cursor-pointer hover:border-amber-400 transition-all shadow-md"
                                  >
                                    <img 
                                      src={item.photoUrl} 
                                      alt={item.title}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2">
                                      <span className="text-[10px] font-bold text-white truncate">
                                        Pto {item.itemId} ({item.selectedValue})
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Firma del Operador */}
                          {sub.signatureDataUrl && (
                            <div className="flex items-center gap-4 p-3 bg-slate-900 rounded-xl border border-slate-800">
                              <div className="w-24 h-12 bg-white rounded border border-slate-700 flex items-center justify-center p-1">
                                <img src={sub.signatureDataUrl} alt="Firma" className="max-h-full max-w-full object-contain" />
                              </div>
                              <div className="text-xs">
                                <span className="font-bold text-white block">Firmado por: {sub.clarificationName || sub.operatorName}</span>
                                <span className="text-[10px] text-slate-400">Operador Habilitado SRT 960/15</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* PIE DEL MODAL */}
          <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>
              Mostrando {filteredSubmissions.length} registro(s) de inspección
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all"
            >
              Cerrar
            </button>
          </div>

        </div>
      </div>

      {/* MODAL PARA IMPRIMIR ACTA OFICIAL */}
      <ForkliftChecklistOfficialSheetModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        submission={submissionForPrint}
        company={company}
        machine={machines.find(m => m.id === submissionForPrint?.machineId || m.internalCode === submissionForPrint?.machineCode)}
      />

      {/* MODAL DE ZOOM DE FOTO */}
      {zoomedPhoto && (
        <div 
          onClick={() => setZoomedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md cursor-pointer"
        >
          <div className="relative max-w-3xl max-h-[85vh] bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl p-2" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-3 border-b border-slate-800 text-white">
              <span className="text-xs font-bold">{zoomedPhoto.title}</span>
              <button onClick={() => setZoomedPhoto(null)} className="p-1 hover:text-amber-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-2 flex items-center justify-center">
              <img src={zoomedPhoto.url} alt="Evidencia ampliada" className="max-h-[70vh] w-auto rounded-lg object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
