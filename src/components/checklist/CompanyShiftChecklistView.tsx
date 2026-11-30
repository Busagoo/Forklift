'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  COMPANY_CHECKLIST_23_ITEMS, 
  CompanyChecklistTemplateItem,
  ShiftType 
} from '../../data/companyChecklistMaster';
import { CompanyShiftChecklistSubmission, CompanyChecklistItemAnswer } from '../../types/companyChecklist';
import { Machine, User, WorkOrder, Company } from '../../types/gmao';
import { ExcelExportService } from '../../services/excelExportService';
import { ForkliftQrScannerModal } from './ForkliftQrScannerModal';
import { ForkliftQrPrintModal } from './ForkliftQrPrintModal';
import { CompanyChecklistHistoryModal } from './CompanyChecklistHistoryModal';
import { useAuth } from '../../context/AuthContext';
import { offlineSyncQueue, SyncState } from '../../services/offlineSyncQueue';
import { 
  ClipboardCheck, 
  AlertTriangle, 
  CheckCircle2, 
  FileSpreadsheet, 
  Save, 
  RotateCcw, 
  Zap, 
  Clock, 
  Fuel, 
  Truck, 
  User as UserIcon, 
  PenTool, 
  ShieldAlert, 
  Calendar,
  Layers,
  ChevronDown,
  Info,
  Check,
  QrCode,
  Camera,
  Printer,
  Wifi,
  WifiOff,
  Image as ImageIcon,
  Trash2,
  Sparkles,
  HardHat,
  History
} from 'lucide-react';

interface CompanyShiftChecklistViewProps {
  machines: Machine[];
  operators: User[];
  currentOperator?: User | null;
  previousSubmissions?: CompanyShiftChecklistSubmission[];
  onSubmissionComplete?: (submission: CompanyShiftChecklistSubmission, createdOt?: WorkOrder) => void;
  onNavigateToAdmin?: () => void;
  onSwitchToSrt?: () => void;
}

export function CompanyShiftChecklistView({
  machines,
  operators,
  currentOperator,
  previousSubmissions,
  onSubmissionComplete,
  onNavigateToAdmin,
  onSwitchToSrt
}: CompanyShiftChecklistViewProps) {
  const { currentCompany } = useAuth();

  // Si no hay máquinas cargadas en la flota, mostrar estado de bienvenida limpio
  if (machines.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/30">
          <Truck className="w-7 h-7" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-white">
          No hay autoelevadores registrados en {currentCompany?.name || 'esta empresa'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
          Para realizar el checklist periódico de turno (Check.xls), dé de alta los autoelevadores asignados a esta empresa desde el panel de Administración.
        </p>
        {onNavigateToAdmin && (
          <button
            type="button"
            onClick={onNavigateToAdmin}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-amber-600/30"
          >
            <Truck className="w-4 h-4" />
            <span>Dar de Alta Primer Autoelevador</span>
          </button>
        )}
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // ESTADO DE CABECERA (EQUIPO, TURNO, OPERADOR, HORÓMETROS)
  // --------------------------------------------------------------------------
  const [selectedMachineId, setSelectedMachineId] = useState<string>(machines[0]?.id || '');
  const [selectedShift, setSelectedShift] = useState<'06 A 14' | '14 A 22' | '22 A 06'>('06 A 14');
  const [selectedOperatorName, setSelectedOperatorName] = useState<string>(
    currentOperator?.name?.toUpperCase() || operators[0]?.name?.toUpperCase() || ''
  );
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  
  const currentMachine = machines.find(m => m.id === selectedMachineId) || machines[0];

  // Horómetros
  const [initialHours, setInitialHours] = useState<number>(currentMachine?.currentHours || 10940.0);
  const [finalHours, setFinalHours] = useState<number>((currentMachine?.currentHours || 10940.0) + 7.5);
  const [fuelAddedLiters, setFuelAddedLiters] = useState<number>(0);

  // Modales de QR e Historial
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isQrPrintOpen, setIsQrPrintOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Estado de Conectividad y Cola Offline (IndexedDB)
  const [syncState, setSyncState] = useState<SyncState>({
    isOnline: typeof window !== 'undefined' ? navigator.onLine : true,
    isSyncing: false,
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null
  });

  useEffect(() => {
    const unsubscribe = offlineSyncQueue.subscribe((state) => {
      setSyncState(state);
    });
    return () => unsubscribe();
  }, []);

  const isOnline = syncState.isOnline;

  // Cuando cambia la máquina seleccionada, actualizamos el horómetro inicial
  useEffect(() => {
    if (currentMachine) {
      setInitialHours(currentMachine.currentHours);
      setFinalHours(Number((currentMachine.currentHours + 7.5).toFixed(1)));
    }
  }, [selectedMachineId]);

  // Delta de horas
  const hoursDelta = Number((finalHours - initialHours).toFixed(1));

  // --------------------------------------------------------------------------
  // ESTADO DE LAS RESPUESTAS DE LOS 23 PUNTOS Y FOTOS DE DEFECTO
  // --------------------------------------------------------------------------
  const initializeDefaultAnswers = (): Record<number, string> => {
    const initial: Record<number, string> = {};
    COMPANY_CHECKLIST_23_ITEMS.forEach(item => {
      initial[item.id] = item.recommendedValue;
    });
    return initial;
  };

  const [answers, setAnswers] = useState<Record<number, string>>(initializeDefaultAnswers());
  const [itemPhotos, setItemPhotos] = useState<Record<number, string>>({});
  const [observations, setObservations] = useState<string>('');
  const [clarificationName, setClarificationName] = useState<string>(
    currentOperator?.name || operators[0]?.name || ''
  );

  // File input oculto para captura de fotos de evidencia
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [targetPhotoItemId, setTargetPhotoItemId] = useState<number | null>(null);

  // Firma Digital en Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Feedback y mensajes
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('TODOS');

  // --------------------------------------------------------------------------
  // DETECCIÓN DE DEFECTOS Y VALORES NO CONFORMES
  // --------------------------------------------------------------------------
  const detectedFaults = React.useMemo(() => {
    const faults: { item: CompanyChecklistTemplateItem; value: string }[] = [];
    COMPANY_CHECKLIST_23_ITEMS.forEach(item => {
      const currentVal = answers[item.id];
      if (item.criticalValues.includes(currentVal)) {
        faults.push({ item, value: currentVal });
      }
    });
    return faults;
  }, [answers]);

  const hasCriticalDefects = detectedFaults.length > 0;

  // --------------------------------------------------------------------------
  // MANIPULACIÓN DE FIRMA EN CANVAS
  // --------------------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ef4444'; // Rojo de alto contraste (visible en app oscura y en Excel blanco)
  }, []);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ef4444';
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ef4444';
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  // --------------------------------------------------------------------------
  // CAPTURA Y COMPRESIÓN DE FOTO DE EVIDENCIA
  // --------------------------------------------------------------------------
  const triggerPhotoUpload = (itemId: number) => {
    setTargetPhotoItemId(itemId);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || targetPhotoItemId === null) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Redimensionar para comprimir imagen (máx 800px)
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
          setItemPhotos(prev => ({ ...prev, [targetPhotoItemId]: compressedDataUrl }));
          setSuccessMessage(`📸 Foto de evidencia adjuntada para el Punto ${targetPhotoItemId}.`);
          setTimeout(() => setSuccessMessage(null), 3000);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (itemId: number) => {
    setItemPhotos(prev => {
      const updated = { ...prev };
      delete updated[itemId];
      return updated;
    });
  };

  // --------------------------------------------------------------------------
  // ACCIONES RÁPIDAS EN 1 TOQUE: CONFORMIDAD POR SECCIÓN O TOTAL
  // --------------------------------------------------------------------------
  const handleMarkAllOk = () => {
    const allOk: Record<number, string> = {};
    COMPANY_CHECKLIST_23_ITEMS.forEach(item => {
      allOk[item.id] = item.recommendedValue;
    });
    setAnswers(allOk);
    setItemPhotos({});
    setSuccessMessage('⚡ Los 23 puntos fueron marcados CONFORME / NORMAL.');
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleMarkCategoryOk = (categoryCode: string) => {
    const updated = { ...answers };
    COMPANY_CHECKLIST_23_ITEMS.forEach(item => {
      if (item.category === categoryCode) {
        updated[item.id] = item.recommendedValue;
      }
    });
    setAnswers(updated);
    setSuccessMessage(`✓ Sección "${categoryCode}" marcada CONFORME.`);
    setTimeout(() => setSuccessMessage(null), 2500);
  };

  // --------------------------------------------------------------------------
  // CONSTRUCCIÓN DEL OBJETO DE SUBMISSION
  // --------------------------------------------------------------------------
  const buildSubmissionObject = (): CompanyShiftChecklistSubmission => {
    const itemsAnswers: CompanyChecklistItemAnswer[] = COMPANY_CHECKLIST_23_ITEMS.map(item => {
      const selectedVal = answers[item.id] || item.recommendedValue;
      const isCritical = item.criticalValues.includes(selectedVal);
      const isConforme = !isCritical;
      return {
        itemId: item.id,
        code: item.code,
        title: item.title,
        selectedValue: selectedVal,
        isConforme,
        isCriticalFault: isCritical,
        photoUrl: itemPhotos[item.id],
        observation: isCritical ? `Falla reportada: ${selectedVal}` : undefined
      };
    });

    const criticalSummary = detectedFaults.map(
      f => `Punto ${f.item.id} (${f.item.title}): MARCADO "${f.value}"`
    );

    const canvas = canvasRef.current;
    const sigData = canvas ? canvas.toDataURL() : '';

    return {
      id: `sub-${Date.now()}`,
      companyId: currentCompany?.id,
      clientName: currentMachine?.client?.name || currentCompany?.name || 'Planta Operativa',
      machineId: currentMachine?.id || '',
      machineCode: currentMachine?.internalCode || 'HYSTER Nº 8',
      date: selectedDate,
      shift: selectedShift,
      operatorName: selectedOperatorName,
      operatorCredentialNumber: 'SRT-960-HABILITADO',
      initialHours,
      finalHours,
      hoursWorked: hoursDelta,
      fuelAddedLiters,
      items: itemsAnswers,
      hasCriticalFaults: hasCriticalDefects,
      criticalFaultsSummary: criticalSummary,
      observations,
      signatureDataUrl: sigData,
      clarificationName: clarificationName || selectedOperatorName,
      submittedAt: new Date()
    };
  };

  // --------------------------------------------------------------------------
  // SUBMIT Y REGISTRO (CON ENCOLAMIENTO OFFLINE EN INDEXEDDB)
  // --------------------------------------------------------------------------
  const handleSubmitChecklist = async () => {
    if (finalHours < initialHours) {
      alert('Error en Horómetro: El horómetro final no puede ser inferior al horómetro inicial.');
      return;
    }

    const submission = buildSubmissionObject();
    let createdOt: WorkOrder | undefined;

    if (hasCriticalDefects) {
      createdOt = {
        id: `ot-auto-${Date.now()}`,
        companyId: currentCompany?.id,
        otNumber: Math.floor(1000 + Math.random() * 9000),
        machineId: currentMachine.id,
        type: 'AUXILIO',
        priority: 'URGENTE_MAQUINA_PARADA',
        status: 'PENDIENTE',
        reportedIssue: `🚨 ALERTA LOTO DISPARADA EN CHECKLIST DE TURNO (${submission.shift}). ${detectedFaults.map(f => `[Pto ${f.item.id}] ${f.item.title}: ${f.value}`).join('; ')}. Observación: ${observations || 'Sin nota adicional'}. Operador: ${selectedOperatorName}`,
        hoursAtService: finalHours,
        partsUsed: [],
        checklistItems: [],
        createdAt: new Date()
      };
    }

    // Persistir en cola IndexedDB para garantizar entrega offline y fotos ilimitadas
    try {
      await offlineSyncQueue.enqueueChecklist(submission);
    } catch (queueErr) {
      console.warn('Advertencia encolando en IndexedDB:', queueErr);
    }

    if (onSubmissionComplete) {
      onSubmissionComplete(submission, createdOt);
    }

    // Blanquear formulario tras guardar exitosamente
    setAnswers(initializeDefaultAnswers());
    setItemPhotos({});
    setObservations('');
    setFuelAddedLiters(0);
    clearSignature();
    setActiveCategoryFilter('TODOS');

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    setSuccessMessage(
      hasCriticalDefects
        ? '✅ Guardado con éxito: Equipo inmovilizado y OT de Auxilio despachada al Taller.'
        : !syncState.isOnline
          ? '✅ Guardado con éxito (Offline): Se sincronizará automáticamente al detectar señal.'
          : '✅ Planilla de turno guardada con éxito.'
    );
    setTimeout(() => setSuccessMessage(null), 6000);
  };

  const handleExportCurrentExcel = () => {
    const submissionData = buildSubmissionObject();
    ExcelExportService.exportCompanyShiftChecklistToExcel(submissionData);
  };

  // Filtros por Categoría
  const categories = [
    { id: 'TODOS', label: 'Todos (23)' },
    { id: 'FLUIDOS', label: 'Fluidos & Motor (1-7)' },
    { id: 'RODADO', label: 'Rodado & Mástil (8-10)' },
    { id: 'SEGURIDAD', label: 'Frenos & Seguridad (11-16)' },
    { id: 'MANTENIMIENTO_SEMANAL', label: 'Sábado Semanal (19-21)' }
  ];

  const filteredItems = COMPANY_CHECKLIST_23_ITEMS.filter(item => {
    if (activeCategoryFilter === 'TODOS') return true;
    if (activeCategoryFilter === 'FLUIDOS') return item.category === 'FLUIDOS' || item.category === 'MOTOR_ENFRIAMIENTO';
    if (activeCategoryFilter === 'RODADO') return item.category === 'RODADO' || item.category === 'MECANICA_MASTIL';
    if (activeCategoryFilter === 'SEGURIDAD') return item.category === 'SEGURIDAD' || item.category === 'SEGURIDAD_FRENOS' || item.category === 'ESTRUCTURAL';
    if (activeCategoryFilter === 'MANTENIMIENTO_SEMANAL') return item.category === 'MANTENIMIENTO_SEMANAL' || item.frequency === 'SEMANAL_SABADO';
    return true;
  });

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Input de archivo oculto para captura de cámara */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Modal Lector de QR */}
      <ForkliftQrScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        machines={machines}
        onSelectMachine={(m) => {
          setSelectedMachineId(m.id);
          setSuccessMessage(`📷 Autoelevador "${m.internalCode}" identificado con éxito.`);
          setTimeout(() => setSuccessMessage(null), 3500);
        }}
      />

      {/* Modal Impresor de Sticker QR */}
      <ForkliftQrPrintModal
        isOpen={isQrPrintOpen}
        onClose={() => setIsQrPrintOpen(false)}
        machine={currentMachine}
        company={currentCompany}
      />

      {/* Modal Historial y Auditoría de Inspecciones */}
      <CompanyChecklistHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        submissions={previousSubmissions || []}
        machines={machines}
        company={currentCompany}
      />

      {/* Mensaje de éxito temporal arriba de todo */}
      {successMessage && (
        <div className="bg-emerald-950/95 border-2 border-emerald-500 rounded-2xl p-4 text-emerald-100 text-sm font-bold flex items-center gap-3 shadow-lg shadow-emerald-950/50 animate-in fade-in">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* CABECERA INDUSTRIAL ULTRA ESTÉTICA Y RESPONSIVE */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <ClipboardCheck className="w-3 h-3 text-amber-400" />
                Planilla de Turno
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                {currentCompany.name}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                isOnline 
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700' 
                  : 'bg-amber-950/80 text-amber-300 border border-amber-700'
              }`}>
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {isOnline ? 'Online' : 'Offline'}
              </span>

              {syncState.pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => offlineSyncQueue.syncPendingNow()}
                  disabled={syncState.isSyncing}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 flex items-center gap-1.5 transition-all animate-pulse"
                  title="Haga clic para forzar la sincronización de checklists pendientes"
                >
                  <RotateCcw className={`w-3 h-3 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
                  <span>{syncState.pendingCount} en cola {syncState.isSyncing ? '(Sincronizando...)' : '(Enviar)'}</span>
                </button>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Mantenimiento Periódico de Autoelevadores</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Inspección obligatoria de turno (23 puntos técnicos). Res. SRT 960/2015.
            </p>
          </div>

          {/* Acciones Rápidas: Escaneo QR e Impresión */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsQrScannerOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 active:scale-95"
              title="Escanear código QR en el autoelevador"
            >
              <Camera className="w-4 h-4" />
              <span>Escanear QR</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQrPrintOpen(true)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold text-xs transition-all flex items-center gap-1.5"
              title="Ver e imprimir sticker QR para este equipo"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Sticker QR</span>
            </button>

            <button
              type="button"
              onClick={handleMarkAllOk}
              className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs transition-all flex items-center gap-1.5 active:scale-95"
              title="Marcar todos los puntos normales en 1 toque"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Todo Conforme</span>
            </button>

            <button
              type="button"
              onClick={() => setIsHistoryModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold text-xs transition-all flex items-center gap-1.5"
              title="Ver historial de inspecciones y actas oficiales anteriores"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span>Historial ({previousSubmissions?.length || 0})</span>
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* SELECTOR DE MODALIDAD: PLANILLA 23 PUNTOS VS PROTOCOLO SRT 960 */}
        {/* ------------------------------------------------------------------ */}
        {onSwitchToSrt && (
          <div className="flex items-center gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800 w-fit">
            <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1.5 cursor-default">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Planilla Diaria (23 Pts)</span>
            </span>
            <button
              type="button"
              onClick={onSwitchToSrt}
              className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white font-bold text-xs transition-colors flex items-center gap-1.5"
            >
              <HardHat className="w-3.5 h-3.5 text-amber-400" />
              <span>Protocolo Res. SRT 960/15</span>
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* PARÁMETROS OPERATIVOS: AUTOELEVADOR, TURNO, OPERADOR Y FECHA */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {/* Selector de Autoelevador */}
          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-indigo-400" />
                <span>Autoelevador</span>
              </label>
              <button
                type="button"
                onClick={() => setIsQrScannerOpen(true)}
                className="text-[10px] text-amber-400 hover:underline flex items-center gap-0.5"
              >
                <QrCode className="w-3 h-3" /> QR
              </button>
            </div>
            <select
              value={selectedMachineId}
              onChange={e => setSelectedMachineId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-indigo-500 font-mono"
            >
              {machines.map(m => (
                <option key={m.id} value={m.id}>
                  {m.internalCode} ({m.brand} {m.model})
                </option>
              ))}
            </select>
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>Chasis:</span>
              <span className="font-mono text-slate-300 truncate max-w-[130px]">{currentMachine?.serialNumber}</span>
            </div>
          </div>

          {/* Selector de Turno Rotativo */}
          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Turno de Operación</span>
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(['06 A 14', '14 A 22', '22 A 06'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedShift(t)}
                  className={`py-1.5 px-1 text-center rounded-xl text-xs font-bold transition-all ${
                    selectedShift === t
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-slate-400 text-center">
              {selectedShift === '06 A 14' && 'Mañana'}
              {selectedShift === '14 A 22' && 'Tarde'}
              {selectedShift === '22 A 06' && 'Noche'}
            </p>
          </div>

          {/* Selector de Operador */}
          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Operador a Cargo</span>
            </label>
            <select
              value={selectedOperatorName}
              onChange={e => {
                setSelectedOperatorName(e.target.value);
                setClarificationName(e.target.value);
              }}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-indigo-500"
            >
              {operators.length > 0 ? (
                operators.map(u => (
                  <option key={u.id} value={u.name.toUpperCase()}>
                    {u.name} ({u.role})
                  </option>
                ))
              ) : currentOperator ? (
                <option value={currentOperator.name.toUpperCase()}>
                  {currentOperator.name} ({currentOperator.role})
                </option>
              ) : null}
            </select>
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>Habilitación:</span>
              <span className="font-semibold text-emerald-400">SRT 960 Apto Vigente</span>
            </div>
          </div>

          {/* Fecha */}
          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              <span>Fecha del Turno</span>
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-indigo-500"
            />
            <div className="mt-1 text-[10px] text-slate-400 text-right">
              Registro Digital Auditado
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* CONTROL DE HORÓMETRO INICIAL / FINAL Y COMBUSTIBLE */}
        {/* ------------------------------------------------------------------ */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1">
              Horómetro Inicial (hs)
            </label>
            <input
              type="number"
              step="0.1"
              value={initialHours}
              onChange={e => setInitialHours(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1">
              Horómetro Final (hs)
            </label>
            <input
              type="number"
              step="0.1"
              value={finalHours}
              onChange={e => setFinalHours(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Horas Operadas
            </span>
            <span className={`text-base font-black font-mono ${hoursDelta < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {hoursDelta < 0 ? '⚠️ Inválido' : `+${hoursDelta.toFixed(1)} hs`}
            </span>
            {hoursDelta > 16 && (
              <span className="block text-[9px] text-amber-400 font-bold">⚠️ &gt; 16 hs en turno</span>
            )}
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1 flex items-center gap-1">
              <Fuel className="w-3.5 h-3.5 text-amber-400" />
              <span>Agregado Combustible</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="1"
                min="0"
                value={fuelAddedLiters}
                onChange={e => setFuelAddedLiters(parseInt(e.target.value) || 0)}
                placeholder="0"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500"
              />
              <span className="text-xs font-bold text-slate-400 whitespace-nowrap">Lts / GLP</span>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* ALERTA CRÍTICA DINÁMICA SI HAY DEFECTOS CON FOTOS */}
      {/* -------------------------------------------------------------------- */}
      {hasCriticalDefects && (
        <div className="bg-red-950/90 border-2 border-red-600 rounded-3xl p-5 text-white shadow-2xl shadow-red-950/50 animate-in fade-in space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-red-600 rounded-2xl text-white flex-shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-red-200">
                🚨 ALERTA LOTO: Se han detectado {detectedFaults.length} desvío(s) crítico(s)
              </h3>
              <p className="text-xs text-red-300 mt-1 leading-relaxed">
                El autoelevador debe ser inmovilizado bajo el protocolo <strong>"FUERA DE SERVICIO" (Res. SRT 960/15)</strong>. Se adjuntará evidencia fotográfica a la Orden de Trabajo Urgente.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-red-800/60">
            {detectedFaults.map(f => (
              <div key={f.item.id} className="p-2.5 rounded-xl bg-red-900/40 border border-red-700/60 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-white block">
                    Pto {f.item.id}: {f.item.title}
                  </span>
                  <span className="text-[10px] text-red-300 font-mono">
                    Valor marcado: <strong>"{f.value}"</strong>
                  </span>
                </div>
                {itemPhotos[f.item.id] ? (
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-red-400 flex-shrink-0">
                    <img src={itemPhotos[f.item.id]} alt="Evidencia" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => triggerPhotoUpload(f.item.id)}
                    className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 flex-shrink-0"
                  >
                    <Camera className="w-3 h-3" /> Foto
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* FILTROS POR BLOQUE (SIN DESLIZAMIENTO HORIZONTAL EN MÓVIL) */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategoryFilter(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeCategoryFilter === cat.id
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* LISTA ERGONÓMICA DE LOS 23 PUNTOS CON FOTO EN FALLA */}
      {/* -------------------------------------------------------------------- */}
      <div className="space-y-3">
        {filteredItems.map(item => {
          const selectedVal = answers[item.id] || item.recommendedValue;
          const isCritical = item.criticalValues.includes(selectedVal);
          const hasPhoto = !!itemPhotos[item.id];

          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all ${
                isCritical
                  ? 'bg-red-950/30 border-red-500/80 shadow-lg shadow-red-950/20'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Título y metadatos */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono font-bold flex items-center justify-center flex-shrink-0">
                      {item.id}
                    </span>
                    <h4 className="text-sm font-bold text-white">
                      {item.title}
                    </h4>
                    {isCritical && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-red-600 text-white">
                        Defecto
                      </span>
                    )}
                    {item.frequency === 'SEMANAL_SABADO' && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-950 text-blue-300 border border-blue-800">
                        Sábado
                      </span>
                    )}
                  </div>
                  {item.technicalNote && (
                    <p className="text-[11px] text-slate-400 pl-8">
                      💡 {item.technicalNote}
                    </p>
                  )}
                </div>

                {/* Botones selectores de 1 toque */}
                <div className="flex flex-wrap items-center gap-1.5 pl-8 md:pl-0">
                  {item.options.map(opt => {
                    const isSelected = selectedVal === opt;
                    const optIsCritical = item.criticalValues.includes(opt);

                    let buttonClass = 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800';

                    if (isSelected) {
                      if (optIsCritical) {
                        buttonClass = 'bg-red-600 text-white font-black shadow-lg shadow-red-600/30 border-red-500';
                      } else {
                        buttonClass = 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/30 border-amber-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setAnswers(prev => ({ ...prev, [item.id]: opt }));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${buttonClass}`}
                      >
                        {isSelected && !optIsCritical && '✓ '}
                        {isSelected && optIsCritical && '✕ '}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Botón de Captura de Foto de Evidencia si hay desvío */}
              {isCritical && (
                <div className="mt-3 pt-3 border-t border-red-900/40 flex flex-wrap items-center justify-between gap-2 pl-8">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-red-300 font-bold">
                      📸 Evidencia fotográfica de la falla:
                    </span>
                    {hasPhoto ? (
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-lg overflow-hidden border border-red-400">
                          <img src={itemPhotos[item.id]} alt="Foto de defecto" className="w-full h-full object-cover" />
                        </div>
                        <span className="text-[10px] text-emerald-400 font-bold">✓ Foto Cargada</span>
                        <button
                          type="button"
                          onClick={() => removePhoto(item.id)}
                          className="p-1 text-slate-400 hover:text-red-400"
                          title="Eliminar foto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => triggerPhotoUpload(item.id)}
                        className="px-3 py-1 bg-red-600/80 hover:bg-red-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Tomar Foto con Cámara</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* OBSERVACIONES Y FIRMA DIGITAL */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1">
            OBSERVACIONES DEL TURNO
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {[
              'Carro desplazador no funciona',
              'Pérdida en acople hidráulico',
              'Alarma de retroceso sin sonido',
              'Presión de cubiertas normalizada',
              'Filtro de aire sopleteado'
            ].map(chip => (
              <button
                key={chip}
                type="button"
                onClick={() => setObservations(prev => (prev ? `${prev}, ${chip}` : chip))}
                className="text-[11px] px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg transition-colors"
              >
                + {chip}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={observations}
            onChange={e => setObservations(e.target.value)}
            placeholder="Novedades del turno..."
            className="w-full bg-slate-950 border border-slate-700 rounded-2xl p-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Firma Táctil */}
        <div className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-amber-400" />
                <span>Firma Digital Operador</span>
              </label>
              <button
                type="button"
                onClick={clearSignature}
                className="text-[11px] text-slate-400 hover:text-red-400 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpiar</span>
              </button>
            </div>

            <div className="bg-slate-950 border-2 border-dashed border-slate-700 rounded-2xl overflow-hidden relative touch-none">
              <canvas
                ref={canvasRef}
                width={400}
                height={130}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="w-full h-[130px] cursor-crosshair block"
              />
              {!hasSignature && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-600 text-xs font-semibold">
                  Firmar aquí con el dedo o puntero
                </div>
              )}
            </div>
          </div>

          {/* Aclaración y Datos del Operador */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1">
                Aclaración del Operador
              </label>
              <input
                type="text"
                value={clarificationName}
                onChange={e => setClarificationName(e.target.value)}
                placeholder="Nombre y Apellido completo"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>Empresa:</span>
                <span className="font-semibold text-white">{currentCompany.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Horas acumuladas:</span>
                <span className="font-mono font-bold text-slate-200">{finalHours} hs</span>
              </div>
              <div className="flex justify-between">
                <span>Estado:</span>
                <span className={`font-bold ${hasCriticalDefects ? 'text-red-400' : 'text-emerald-400'}`}>
                  {hasCriticalDefects ? 'DESVÍO CRÍTICO REGISTRADO' : 'CONFORME (SIN FALLAS)'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Botones Finales */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExportCurrentExcel}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Descargar Copia Excel</span>
          </button>

          <button
            type="button"
            onClick={handleSubmitChecklist}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar y Registrar Planilla de Turno</span>
          </button>
        </div>
      </div>
    </div>
  );
}
