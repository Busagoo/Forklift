'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  WorkOrder, 
  Machine,
  Part, 
  ChecklistItemRecord, 
  ChecklistSection, 
  ChecklistItemStatus,
  WorkOrderPartItem,
  WorkOrderType,
  WorkOrderPriority
} from '../../types/gmao';
import { STANDARD_FORKLIFT_CHECKLIST } from '../../data/standardChecklist';
import { SignaturePad } from './SignaturePad';
import { 
  Wrench, 
  Gauge, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Plus, 
  Trash2, 
  Save, 
  ShieldCheck, 
  Layers, 
  Clock, 
  MapPin, 
  UserCheck, 
  ChevronRight,
  Info,
  Truck,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  DollarSign,
  AlertOctagon,
  Flame,
  Zap,
  Fuel,
  Check
} from 'lucide-react';

interface TechnicianWorkOrderViewProps {
  machines: Machine[];
  workOrders: WorkOrder[];
  initialWorkOrder?: WorkOrder | null;
  availablePartsCatalog: Part[];
  onFinalizeWorkOrder: (finalizedData: {
    workOrderId: string;
    machineId: string;
    hoursAtService: number;
    checklistItems: ChecklistItemRecord[];
    partsUsed: WorkOrderPartItem[];
    signatureUrl: string;
    signedByName: string;
    signedByDni: string;
    rootCause?: string;
  }) => Promise<void>;
  onStartRepairForMachine?: (machineId: string, reportedIssue: string) => void;
  onSelectWorkOrder?: (wo: WorkOrder) => void;
  onReturnToDashboard?: () => void;
}

const SECTION_LABELS: Record<ChecklistSection, { label: string; icon: string }> = {
  SEGURIDAD: { label: 'Seguridad y Cabina', icon: '🛡️' },
  HIDRAULICA: { label: 'Sistema Hidráulico', icon: '💧' },
  MOTOR_BATERIA: { label: 'Motor / Batería', icon: '⚡' },
  MASTIL_CADENAS: { label: 'Mástil y Cadenas', icon: '⛓️' },
  FRENOS_RUEDAS: { label: 'Frenos y Rodado', icon: '🛞' }
};

// Generador de items base de inspección técnica
function buildDefaultChecklist(machineType?: string): ChecklistItemRecord[] {
  return STANDARD_FORKLIFT_CHECKLIST
    .filter(item => !item.applicableTo || !machineType || item.applicableTo.includes(machineType as any))
    .map(item => ({
      id: `chk-${item.id}`,
      section: item.section,
      taskDescription: `${item.taskDescription}${item.technicalNotes ? ` (${item.technicalNotes})` : ''}`,
      status: 'OK' as ChecklistItemStatus,
      observation: ''
    }));
}

export const TechnicianWorkOrderView: React.FC<TechnicianWorkOrderViewProps> = ({
  machines,
  workOrders,
  initialWorkOrder,
  availablePartsCatalog,
  onFinalizeWorkOrder,
  onStartRepairForMachine,
  onSelectWorkOrder,
  onReturnToDashboard
}) => {
  // --------------------------------------------------------------------------
  // LISTADO Y SELECCIÓN DE AUTOELEVADORES Y ÓRDENES
  // --------------------------------------------------------------------------
  const brokenMachines = useMemo(() => {
    return machines.filter(m => m.status === 'EN_REPARACION');
  }, [machines]);

  const activeWorkOrders = useMemo(() => {
    return workOrders.filter(wo => wo.status === 'PENDIENTE' || wo.status === 'ASIGNADA' || wo.status === 'EN_CURSO');
  }, [workOrders]);

  // Máquina actualmente seleccionada
  const [selectedMachineId, setSelectedMachineId] = useState<string>(() => {
    if (initialWorkOrder?.machineId) return initialWorkOrder.machineId;
    if (brokenMachines.length > 0) return brokenMachines[0].id;
    if (activeWorkOrders.length > 0) return activeWorkOrders[0].machineId;
    return machines[0]?.id || '';
  });

  const currentMachine = useMemo(() => {
    return machines.find(m => m.id === selectedMachineId) || machines[0];
  }, [machines, selectedMachineId]);

  // Orden de trabajo asociada a la máquina seleccionada (si existe)
  const currentWorkOrder = useMemo(() => {
    // Si la prop inicial coincide con la máquina seleccionada, usarla
    if (initialWorkOrder && initialWorkOrder.machineId === selectedMachineId) {
      return initialWorkOrder;
    }
    // Buscar orden activa para la máquina
    const foundActive = activeWorkOrders.find(wo => wo.machineId === selectedMachineId);
    if (foundActive) return foundActive;
    // O cualquier orden previa de la máquina
    return workOrders.find(wo => wo.machineId === selectedMachineId) || null;
  }, [selectedMachineId, initialWorkOrder, activeWorkOrders, workOrders]);

  // --------------------------------------------------------------------------
  // ESTADOS DEL FORMULARIO DE REPARACIÓN
  // --------------------------------------------------------------------------
  const [hoursAtService, setHoursAtService] = useState<number>(() => {
    return currentWorkOrder?.hoursAtService || currentMachine?.currentHours || 0;
  });

  const [checklist, setChecklist] = useState<ChecklistItemRecord[]>(() => {
    if (currentWorkOrder?.checklistItems && currentWorkOrder.checklistItems.length > 0) {
      return currentWorkOrder.checklistItems;
    }
    return buildDefaultChecklist(currentMachine?.type);
  });

  const [partsUsed, setPartsUsed] = useState<WorkOrderPartItem[]>(() => {
    return currentWorkOrder?.partsUsed || [];
  });

  const [rootCause, setRootCause] = useState<string>(() => {
    return currentWorkOrder?.rootCause || currentWorkOrder?.reportedIssue || '';
  });

  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [selectedPartQty, setSelectedPartQty] = useState<number>(1);

  // Conformidad y Firma
  const [signatureData, setSignatureData] = useState<string>(currentWorkOrder?.signatureUrl || '');
  const [signedByName, setSignedByName] = useState<string>(currentWorkOrder?.signedByName || '');
  const [signedByDni, setSignedByDni] = useState<string>(currentWorkOrder?.signedByDni || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeSectionTab, setActiveSectionTab] = useState<ChecklistSection>('SEGURIDAD');

  // Actualizar estados al cambiar de máquina o de orden seleccionada
  useEffect(() => {
    if (currentMachine) {
      const baseH = currentWorkOrder?.hoursAtService || currentMachine.currentHours;
      setHoursAtService(baseH);

      if (currentWorkOrder?.checklistItems && currentWorkOrder.checklistItems.length > 0) {
        setChecklist(currentWorkOrder.checklistItems);
      } else {
        setChecklist(buildDefaultChecklist(currentMachine.type));
      }

      setPartsUsed(currentWorkOrder?.partsUsed || []);
      setRootCause(currentWorkOrder?.rootCause || currentWorkOrder?.reportedIssue || '');
      setSignatureData(currentWorkOrder?.signatureUrl || '');
      setSignedByName(currentWorkOrder?.signedByName || '');
      setSignedByDni(currentWorkOrder?.signedByDni || '');
    }
  }, [selectedMachineId, currentWorkOrder?.id]);

  const baseHours = currentMachine?.currentHours || 0;
  const isHorometerValid = hoursAtService >= baseHours;
  const horometerDelta = Math.max(0, Number((hoursAtService - baseHours).toFixed(1)));

  // Conteo de items en checklist
  const totalItems = checklist.length;
  const okItems = checklist.filter(c => c.status === 'OK').length;
  const alertItems = checklist.filter(c => c.status === 'REQUIERE_ATENCION').length;
  const naItems = checklist.filter(c => c.status === 'NO_APLICA').length;

  // Manejo de cambio de estado de un item
  const handleChecklistStatusChange = (index: number, newStatus: ChecklistItemStatus) => {
    setChecklist(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], status: newStatus };
      return copy;
    });
  };

  const handleChecklistObservationChange = (index: number, obs: string) => {
    setChecklist(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], observation: obs };
      return copy;
    });
  };

  // Marcar todos los ítems como OK
  const handleApproveAllOk = () => {
    setChecklist(prev => prev.map(item => ({ ...item, status: 'OK' })));
  };

  // Restablecer checklist estándar de fabricante
  const handleResetChecklist = () => {
    setChecklist(buildDefaultChecklist(currentMachine?.type));
  };

  // Agregar repuesto imputado
  const handleAddPart = () => {
    if (!selectedPartId) return;
    const partObj = availablePartsCatalog.find(p => p.id === selectedPartId);
    if (!partObj) return;

    const existingIndex = partsUsed.findIndex(p => p.partId === selectedPartId);
    if (existingIndex >= 0) {
      setPartsUsed(prev => {
        const copy = [...prev];
        copy[existingIndex].quantityUsed += selectedPartQty;
        return copy;
      });
    } else {
      setPartsUsed(prev => [
        ...prev,
        {
          partId: partObj.id,
          part: partObj,
          quantityUsed: selectedPartQty,
          unitCostAtTime: Number(partObj.unitCost)
        }
      ]);
    }

    setSelectedPartId('');
    setSelectedPartQty(1);
  };

  const handleRemovePart = (partId: string) => {
    setPartsUsed(prev => prev.filter(p => p.partId !== partId));
  };

  const totalPartsCost = partsUsed.reduce(
    (sum, p) => sum + (p.unitCostAtTime || p.part?.unitCost || 0) * p.quantityUsed,
    0
  );

  // Agregar síntoma rápido al diagnóstico
  const handleAppendSymptom = (text: string) => {
    setRootCause(prev => {
      const clean = prev.trim();
      return clean ? `${clean}. ${text}` : text;
    });
  };

  // Iniciar reparación para máquina que no tiene OT
  const handleStartNewRepair = () => {
    if (!currentMachine) return;
    if (onStartRepairForMachine) {
      onStartRepairForMachine(
        currentMachine.id,
        `Reparación e intervención técnica directa en taller para ${currentMachine.internalCode}`
      );
    }
  };

  // Guardar y Finalizar la Reparación
  const handleSubmit = async () => {
    if (!currentMachine) {
      alert('Seleccione un autoelevador para finalizar la reparación.');
      return;
    }
    if (!isHorometerValid) {
      alert(`Error en Horómetro: No puede ser menor a la lectura de base (${baseHours} hs).`);
      return;
    }
    if (!signatureData) {
      alert('Se requiere la firma digital del responsable para cerrar formalmente la Orden de Trabajo.');
      return;
    }
    if (!signedByName.trim()) {
      alert('Por favor ingrese el nombre del responsable de planta o supervisor que firma.');
      return;
    }

    try {
      setIsSubmitting(true);
      const effectiveOtId = currentWorkOrder?.id || `wo-repair-${Date.now()}`;
      await onFinalizeWorkOrder({
        workOrderId: effectiveOtId,
        machineId: currentMachine.id,
        hoursAtService,
        checklistItems: checklist,
        partsUsed,
        signatureUrl: signatureData,
        signedByName,
        signedByDni,
        rootCause: rootCause || 'Reparación técnica y mantenimiento completados satisfactoriamente.'
      });
    } catch (err: any) {
      alert(`Error al finalizar reparación: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Si no hay máquinas cargadas en la flota
  if (machines.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-blue-500/20 text-blue-400 mx-auto flex items-center justify-center border border-blue-500/30">
          <Wrench className="w-7 h-7" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-white">
          No hay autoelevadores en la flota
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          Para realizar reparaciones o servicios de taller, primero debe dar de alta al menos un autoelevador desde el panel de administración.
        </p>
        {onReturnToDashboard && (
          <button
            type="button"
            onClick={onReturnToDashboard}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Dashboard</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-20">
      {/* ---------------------------------------------------- */}
      {/* ENCABEZADO DEL TALLER CON BOTÓN DE RETORNO */}
      {/* ---------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-500/20 text-blue-300 border border-blue-500/30">
              Servicio Técnico Especializado
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Gestión GMAO
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-blue-500" />
            <span>Taller Mecánico & Reparaciones</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Seleccione el autoelevador a reparar, complete la inspección técnica, impute repuestos y asiente el nuevo horómetro para restablecerlo a <span className="text-emerald-400 font-bold">OPERATIVO</span>.
          </p>
        </div>

        {onReturnToDashboard && (
          <button
            type="button"
            onClick={onReturnToDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all self-start md:self-center active:scale-95 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Flota</span>
          </button>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* BANNER / SELECTOR DE UNIDADES A REPARAR */}
      {/* ---------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Autoelevador a Reparar / Intervenir
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/60 text-red-300 border border-red-800/80 font-bold">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              {brokenMachines.length} Rotos / En Reparación
            </span>
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-950/60 text-indigo-300 border border-indigo-800/80 font-bold">
              {activeWorkOrders.length} OTs Abiertas
            </span>
          </div>
        </div>

        {/* Dropdown Principal de Selección de Autoelevador */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Elegir Unidad de la Flota:
            </label>
            <select
              value={selectedMachineId}
              onChange={e => setSelectedMachineId(e.target.value)}
              className="w-full text-sm font-bold px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              <optgroup label="🚨 AUTOELEVADORES EN REPARACIÓN / FALLA DETECTADA">
                {brokenMachines.map(m => (
                  <option key={m.id} value={m.id}>
                    🔴 [{m.internalCode}] {m.brand} {m.model} • {m.currentHours.toFixed(1)} hs (PARADA / EN REPARACIÓN)
                  </option>
                ))}
              </optgroup>
              <optgroup label="🚜 FLOTA DISPONIBLE & SERVICES PREVENTIVOS">
                {machines
                  .filter(m => m.status !== 'EN_REPARACION')
                  .map(m => (
                    <option key={m.id} value={m.id}>
                      🟢 [{m.internalCode}] {m.brand} {m.model} • {m.currentHours.toFixed(1)} hs ({m.status})
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          {/* Ficha Rápida del Autoelevador Seleccionado */}
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Estado Actual:</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  currentMachine?.status === 'EN_REPARACION'
                    ? 'bg-red-950 text-red-300 border border-red-800 animate-pulse'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {currentMachine?.status === 'EN_REPARACION' ? '🚨 EN REPARACIÓN' : 'OPERATIVO'}
              </span>
            </div>
            <div className="mt-2 text-xs font-mono font-bold text-slate-200">
              Cliente: <span className="text-white">{currentMachine?.client?.name || 'Base Propia'}</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              Capacidad: {currentMachine?.capacityKg} kg • {currentMachine?.mastType}
            </div>
          </div>
        </div>

        {/* Notificación si la máquina no tiene OT abierta aún */}
        {!currentWorkOrder && currentMachine && (
          <div className="p-3 rounded-2xl bg-amber-950/30 border border-amber-800/60 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>
                El autoelevador <strong>{currentMachine.internalCode}</strong> no tiene una orden de trabajo abierta asignada.
              </span>
            </div>
            <button
              type="button"
              onClick={handleStartNewRepair}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-xl text-xs transition-all flex-shrink-0 shadow-sm"
            >
              Iniciar OT en Taller
            </button>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* TARJETA 1: REGISTRO DE HORÓMETRO CON VALIDACIÓN */}
      {/* ---------------------------------------------------- */}
      <section className="bg-slate-900 rounded-3xl p-5 shadow-xl border border-slate-800">
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Lectura y Asiento de Horómetro
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Lectura Anterior de Base: <strong className="text-white">{baseHours.toFixed(1)} hs</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Horómetro al Finalizar la Reparación (hs)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                min={baseHours}
                value={hoursAtService}
                onChange={e => setHoursAtService(parseFloat(e.target.value) || 0)}
                className={`w-full text-2xl font-black font-mono px-4 py-3 rounded-2xl border ${
                  !isHorometerValid
                    ? 'border-red-500 bg-red-950/30 text-red-300'
                    : 'border-slate-700 bg-slate-950 text-white'
                } focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all`}
              />
              <span className="absolute right-4 top-3.5 text-sm font-bold text-slate-500">HS</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
            {!isHorometerValid ? (
              <p className="text-xs text-red-400 flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                El horómetro no puede ser inferior a las {baseHours.toFixed(1)} hs registradas previamente.
              </p>
            ) : (
              <div className="space-y-1">
                <p className="text-xs text-emerald-400 flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  Horómetro válido y actualizado (+{horometerDelta} hs de operación).
                </p>
                <p className="text-[11px] text-slate-400">
                  Al finalizar la OT, el semáforo de services se recalculará automáticamente con esta nueva lectura.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- */}
      {/* TARJETA 2: DIAGNÓSTICO, CAUSA RAÍZ Y ACCIONES */}
      {/* ---------------------------------------------------- */}
      <section className="bg-slate-900 rounded-3xl p-5 shadow-xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <label className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" />
            <span>Informe Técnico / Trabajos Realizados</span>
          </label>
          <span className="text-xs text-slate-400">Inserción rápida con un clic:</span>
        </div>

        {/* Chips de Reparaciones Frecuentes */}
        <div className="flex flex-wrap gap-1.5">
          {[
            '🔧 Service preventivo 250 hs completado',
            '💧 Fuga en vástago de cilindro solucionada',
            '🛞 Regulación y purga de frenos realizada',
            '⛓️ Tensión simétrica de cadenas calibrada',
            '⚡ Conector Anderson y bornes de batería limpios',
            '🛢️ Cambio de aceite hidráulico ISO 68 y filtro'
          ].map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => handleAppendSymptom(tag)}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all active:scale-95"
            >
              + {tag}
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={rootCause}
          onChange={e => setRootCause(e.target.value)}
          placeholder="Describa las reparaciones realizadas, piezas sustituidas, ajustes efectuados y pruebas operativas de carga..."
          className="w-full text-xs p-3.5 rounded-2xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </section>

      {/* ---------------------------------------------------- */}
      {/* TARJETA 3: CHECKLIST DE INSPECCIÓN TÉCNICA DINÁMICO */}
      {/* ---------------------------------------------------- */}
      <section className="bg-slate-900 rounded-3xl p-5 shadow-xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                Checklist Técnico de Inspección
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Inspección técnica dividida por subsistemas con validación de puntos críticos
            </p>
          </div>

          {/* Acciones Rápidas del Checklist */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApproveAllOk}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
              title="Aprobar todos los puntos de la inspección como OK"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Aprobar Todo OK</span>
            </button>

            <button
              type="button"
              onClick={handleResetChecklist}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
              title="Restablecer ítems a la plantilla estándar del fabricante"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer</span>
            </button>
          </div>
        </div>

        {/* Resumen Contador */}
        <div className="flex items-center gap-3 text-xs font-bold p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
          <span className="text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> {okItems} Conformes
          </span>
          <span className="text-slate-600">|</span>
          <span className={alertItems > 0 ? 'text-amber-400 flex items-center gap-1' : 'text-slate-500'}>
            <AlertTriangle className="w-4 h-4" /> {alertItems} Reparados / Observados
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">{totalItems} Puntos Totales</span>
        </div>

        {/* Selector de Pestañas por Subsistema (adaptativo sin scroll horizontal) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 pb-2 border-b border-slate-800">
          {(Object.keys(SECTION_LABELS) as ChecklistSection[]).map(sec => {
            const countInSec = checklist.filter(c => c.section === sec).length;
            const hasAlert = checklist.some(c => c.section === sec && c.status === 'REQUIERE_ATENCION');
            const isActive = activeSectionTab === sec;

            return (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSectionTab(sec)}
                className={`flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span>{SECTION_LABELS[sec].icon}</span>
                <span className="truncate">{SECTION_LABELS[sec].label}</span>
                <span className="text-[10px] opacity-75 font-mono">({countInSec})</span>
                {hasAlert && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 ml-0.5 animate-pulse flex-shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Lista de Tareas Filtradas por Subsistema */}
        <div className="space-y-3">
          {checklist
            .map((item, originalIndex) => ({ item, originalIndex }))
            .filter(({ item }) => item.section === activeSectionTab)
            .map(({ item, originalIndex }) => (
              <div
                key={originalIndex}
                className={`p-3.5 rounded-2xl border transition-all ${
                  item.status === 'REQUIERE_ATENCION'
                    ? 'bg-amber-950/20 border-amber-800/80'
                    : 'bg-slate-950 border-slate-800'
                } space-y-2`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-200 leading-relaxed flex-1">
                    {item.taskDescription}
                  </p>

                  {/* Botones de Selección Directa (OK / ATENCIÓN / N-A) */}
                  <div className="flex items-center gap-1 self-end sm:self-center flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleChecklistStatusChange(originalIndex, 'OK')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                        item.status === 'OK'
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>OK</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleChecklistStatusChange(originalIndex, 'REQUIERE_ATENCION')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                        item.status === 'REQUIERE_ATENCION'
                          ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Atención</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleChecklistStatusChange(originalIndex, 'NO_APLICA')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                        item.status === 'NO_APLICA'
                          ? 'bg-slate-700 text-white'
                          : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>N/A</span>
                    </button>
                  </div>
                </div>

                {/* Campo de Observación Técnica si el ítem requiere atención o ya tiene texto */}
                {(item.status === 'REQUIERE_ATENCION' || item.observation) && (
                  <div className="pt-1">
                    <input
                      type="text"
                      placeholder="Detalle de la reparación efectuada o acción correctiva..."
                      value={item.observation || ''}
                      onChange={e => handleChecklistObservationChange(originalIndex, e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-amber-800/80 bg-slate-900 text-amber-200 placeholder-amber-700/60 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>
            ))}
        </div>
      </section>

      {/* ---------------------------------------------------- */}
      {/* TARJETA 4: REPUESTOS E INSUMOS CONSUMIDOS */}
      {/* ---------------------------------------------------- */}
      <section className="bg-slate-900 rounded-3xl p-5 shadow-xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Repuestos e Insumos Imputados
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-400 font-mono">
            {partsUsed.length} ítems consumidos
          </span>
        </div>

        {/* Selector de Repuesto del Catálogo */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
            Imputar Repuesto desde Catálogo de Stock
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedPartId}
              onChange={e => setSelectedPartId(e.target.value)}
              className="flex-1 text-xs px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Seleccionar Repuesto, Filtro o Fluido --</option>
              {availablePartsCatalog.map(p => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} • Stock: {p.stockQuantity} u. • ${p.unitCost.toLocaleString('es-AR')}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={selectedPartQty}
                onChange={e => setSelectedPartQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-20 text-center text-xs font-bold py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white"
                title="Cantidad utilizada"
              />

              <button
                type="button"
                onClick={handleAddPart}
                disabled={!selectedPartId}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tabla de Repuestos Cargados */}
        {partsUsed.length === 0 ? (
          <p className="text-xs text-slate-500 italic text-center py-3">
            No se han imputado repuestos en esta orden de trabajo todavía.
          </p>
        ) : (
          <div className="space-y-2">
            {partsUsed.map(item => {
              const unitPrice = item.unitCostAtTime || item.part?.unitCost || 0;
              const subtotal = unitPrice * item.quantityUsed;

              return (
                <div
                  key={item.partId}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs"
                >
                  <div className="flex-1 pr-3">
                    <span className="font-bold text-white block">
                      {item.part?.name || item.partId}
                    </span>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      SKU: {item.part?.sku} • {item.quantityUsed} u. × ${unitPrice.toLocaleString('es-AR')} = <strong className="text-emerald-400">${subtotal.toLocaleString('es-AR')}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemovePart(item.partId)}
                    className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-900 rounded-xl transition-colors"
                    title="Eliminar repuesto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}

            {totalPartsCost > 0 && (
              <div className="pt-2 flex justify-end text-xs font-bold text-slate-300">
                <span>Costo Total en Repuestos: <strong className="text-emerald-400 font-mono">${totalPartsCost.toLocaleString('es-AR')}</strong></span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ---------------------------------------------------- */}
      {/* TARJETA 5: CONFORMIDAD, FIRMA DIGITAL & CIERRE */}
      {/* ---------------------------------------------------- */}
      <section className="bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <UserCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Validación de Conformidad & Firma de Cierre
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Responsable de Planta / Supervisor
            </label>
            <input
              type="text"
              placeholder="Ej. Ing. Carlos Méndez (Jefe de Mantenimiento)"
              value={signedByName}
              onChange={e => setSignedByName(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              DNI / Legajo del Firmante
            </label>
            <input
              type="text"
              placeholder="Ej. 34.892.114"
              value={signedByDni}
              onChange={e => setSignedByDni(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
            Firma Digital en Pantalla (Táctil o Ratón):
          </label>
          <SignaturePad
            onSave={dataUrl => setSignatureData(dataUrl)}
            onClear={() => setSignatureData('')}
          />
        </div>

        {/* Botón de Cierre y Devolución a Operativo */}
        <div className="pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !isHorometerValid}
            className="w-full py-4 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>FINALIZAR REPARACIÓN Y MARCAR COMO OPERATIVO</span>
              </>
            )}
          </button>
          <p className="text-center text-[11px] text-slate-400 mt-2">
            Al presionar este botón, el autoelevador <strong>{currentMachine?.internalCode}</strong> pasará inmediatamente a estado <span className="text-emerald-400 font-bold">OPERATIVO</span> en el Dashboard de Flota.
          </p>
        </div>
      </section>
    </div>
  );
};
