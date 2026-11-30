'use client';

import React, { useState, useEffect } from 'react';
import { 
  OperatorCredential, 
  PreOpCheckItem, 
  PpeComplianceState, 
  EngineOperationMode,
  CheckResultStatus,
  LockoutTagoutState,
  SrtStage 
} from '../../types/srt960';
import { 
  INITIAL_PRE_OP_CHECKS, 
  SRT_OPERATIONAL_RULES, 
  SHIFT_END_PROCEDURES 
} from '../../data/srt960Rules';
import { Machine, User } from '../../types/gmao';
import { LockoutTagoutModal } from './LockoutTagoutModal';
import { SignaturePad } from '../technician/SignaturePad';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertOctagon, 
  CheckCircle2, 
  XCircle, 
  QrCode, 
  HardHat, 
  Eye, 
  Truck, 
  Key, 
  Sliders, 
  Gauge, 
  Lock, 
  ChevronRight, 
  Clock, 
  AlertTriangle, 
  Camera, 
  Sparkles, 
  Award, 
  Calendar,
  Check,
  Fuel,
  Info,
  Zap,
  Flame,
  User as UserIcon,
  RotateCcw,
  Save,
  Plus
} from 'lucide-react';

interface SrtComplianceAppProps {
  machines: Machine[];
  operators: User[];
  currentOperator?: User | null;
  onLotoTriggered?: (lotoInfo: LockoutTagoutState) => void;
  onShiftSubmitted?: (record: any) => void;
  onNavigateToAdmin?: () => void;
}

export const SrtComplianceApp: React.FC<SrtComplianceAppProps> = ({
  machines,
  operators,
  currentOperator,
  onLotoTriggered,
  onShiftSubmitted,
  onNavigateToAdmin
}) => {
  // Si no hay máquinas cargadas en la flota, mostrar estado limpio
  if (machines.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/30">
          <HardHat className="w-7 h-7" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-white">
          No hay autoelevadores registrados en el sistema
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
          Para realizar la inspección pre-operacional obligatoria bajo la Resolución SRT 960/2015, primero debe registrar al menos un autoelevador en su flota.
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
  // ESTADO DE SELECCIÓN DE MÁQUINA, OPERADOR Y TURNO
  // --------------------------------------------------------------------------
  const [selectedMachineId, setSelectedMachineId] = useState<string>(machines[0]?.id || '');
  const selectedMachine = machines.find(m => m.id === selectedMachineId) || machines[0];

  const operatorUsers = operators.filter(u => u.role === 'OPERADOR');
  const availableOperators = operatorUsers.length > 0 ? operatorUsers : operators;
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>(
    currentOperator?.id || availableOperators[0]?.id || ''
  );
  const activeOperator = operators.find(u => u.id === selectedOperatorId) || currentOperator || availableOperators[0];

  // Estado del Wizard de 4 Etapas
  const [currentStage, setCurrentStage] = useState<SrtStage>('STAGE_1_OPERATOR_AUTH');

  // EPPs
  const [ppeState, setPpeState] = useState<PpeComplianceState>({
    calzadoSeguridad: true,
    chalecoReflectivo: true,
    proteccionAuditiva: true,
    cascoSeguridad: true
  });

  // Checklist Pre-Operacional
  const [preOpChecks, setPreOpChecks] = useState<PreOpCheckItem[]>(INITIAL_PRE_OP_CHECKS);
  const [selectedEngineMode, setSelectedEngineMode] = useState<EngineOperationMode>('ENGINE_OFF');

  // Reglas Operativas
  const [rulesAcknowledged, setRulesAcknowledged] = useState(false);

  // Fin de Turno y Estacionamiento
  const [shiftEndProcedures, setShiftEndProcedures] = useState(SHIFT_END_PROCEDURES);
  const [initialHorometer, setInitialHorometer] = useState<number>(selectedMachine?.currentHours || 0);
  const [finalHorometer, setFinalHorometer] = useState<number>(
    Number(((selectedMachine?.currentHours || 0) + 7.5).toFixed(1))
  );
  const [shiftSignature, setShiftSignature] = useState<string>('');
  const [shiftNotes, setShiftNotes] = useState<string>('');

  // Sincronizar horómetros al cambiar de máquina
  useEffect(() => {
    if (selectedMachine) {
      setInitialHorometer(selectedMachine.currentHours);
      setFinalHorometer(Number((selectedMachine.currentHours + 7.5).toFixed(1)));
    }
  }, [selectedMachineId]);

  // Estado LOTO (Bloqueo y Tarjeteo)
  const [isLotoModalOpen, setIsLotoModalOpen] = useState(false);
  const [lotoState, setLotoState] = useState<LockoutTagoutState>({
    isLockedOut: false,
    tagNumber: 'SRT-2026-904',
    reason: '',
    triggeredByCheckId: '',
    timestamp: '',
    operatorName: activeOperator?.name || 'Operador',
    machineCode: selectedMachine?.internalCode || 'AE-01',
    stepsCompleted: {
      stopEquipmentImmediately: false,
      applyOutOfServiceTag: false,
      removeKeyAndDepositSafety: false,
      logMaintenanceTicket: false,
      preventStartupUntilRelease: false
    }
  });

  // Validaciones de la Etapa 1
  const isPpeCompliant = Object.values(ppeState).every(Boolean);
  const isOperatorEligible = isPpeCompliant;

  // Manejo de ítems de checklist
  const handleCheckStatus = (checkId: string, status: CheckResultStatus) => {
    setPreOpChecks(prev =>
      prev.map(c => (c.id === checkId ? { ...c, status } : c))
    );

    // Si se marca NO_CONFORME en un ítem crítico, disparar LOTO
    if (status === 'NO_CONFORME') {
      const item = preOpChecks.find(c => c.id === checkId);
      const newLoto: LockoutTagoutState = {
        isLockedOut: true,
        tagNumber: `SRT-${Math.floor(1000 + Math.random() * 9000)}`,
        reason: `Falla crítica detectada en: ${item?.item} (${item?.condition})`,
        triggeredByCheckId: checkId,
        timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        operatorName: activeOperator?.name || 'Operador',
        machineCode: selectedMachine?.internalCode || 'AE-01',
        stepsCompleted: {
          stopEquipmentImmediately: true,
          applyOutOfServiceTag: false,
          removeKeyAndDepositSafety: false,
          logMaintenanceTicket: true,
          preventStartupUntilRelease: true
        }
      };
      setLotoState(newLoto);
      setIsLotoModalOpen(true);
      if (onLotoTriggered) onLotoTriggered(newLoto);
    }
  };

  const handleQuickFillAllOk = () => {
    setPreOpChecks(prev => prev.map(c => ({ ...c, status: 'CONFORME' })));
  };

  const togglePpe = (key: keyof PpeComplianceState) => {
    setPpeState(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleProcedure = (actionId: string) => {
    setShiftEndProcedures(prev =>
      prev.map(p => (p.actionId === actionId ? { ...p, completed: !p.completed } : p))
    );
  };

  const handleFinishShift = () => {
    if (!shiftSignature) {
      alert('Se requiere la firma del operador para cerrar formalmente el turno.');
      return;
    }
    const allProceduresDone = shiftEndProcedures.every(p => p.completed);
    if (!allProceduresDone) {
      alert('Debe tildar los 4 puntos obligatorios de estacionamiento y retiro de llave.');
      return;
    }

    if (finalHorometer < initialHorometer) {
      alert('El horómetro final no puede ser menor al inicial.');
      return;
    }

    alert(`¡Planilla SRT 960/15 registrada con éxito! Horómetro de ${selectedMachine.internalCode} actualizado a ${finalHorometer} hs.`);
    if (onShiftSubmitted) {
      onShiftSubmitted({
        machineId: selectedMachine.id,
        machineCode: selectedMachine.internalCode,
        operatorName: activeOperator?.name || 'Operador',
        initialHorometer,
        finalHorometer,
        shiftSignature,
        shiftNotes,
        preOpChecks
      });
    }
  };

  const conformCount = preOpChecks.filter(c => c.status === 'CONFORME').length;
  const nonConformCount = preOpChecks.filter(c => c.status === 'NO_CONFORME').length;
  const filteredChecks = preOpChecks.filter(c => c.mode === selectedEngineMode);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* ---------------------------------------------------- */}
      {/* HEADER PRINCIPAL RESPONSIVE (NORMAL, NO MARCO DE CELULAR) */}
      {/* ---------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Normativa Nacional Argentina
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Res. SRT 960/2015 & IRAM 8411
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <HardHat className="w-6 h-6 text-amber-400 flex-shrink-0" />
              <span>Verificación Diaria Obligatoria de Seguridad</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Control pre-operacional, credencial de conductor, reglas de planta y bloqueo LOTO.
            </p>
          </div>

          {/* Banner de LOTO Activo si el equipo está inmovilizado */}
          {lotoState.isLockedOut && (
            <div
              onClick={() => setIsLotoModalOpen(true)}
              className="p-3 bg-red-950/80 border-2 border-red-600 rounded-2xl flex items-center gap-3 text-red-200 cursor-pointer animate-pulse shadow-lg shadow-red-950/40"
            >
              <AlertOctagon className="w-6 h-6 text-red-400 flex-shrink-0" />
              <div>
                <div className="text-xs font-black uppercase text-red-100">EQUIPO INMOVILIZADO (LOTO)</div>
                <div className="text-[11px] font-mono text-red-300">TAG #{lotoState.tagNumber}</div>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* SELECTOR DE MÁQUINA DE LA FLOTA Y OPERADOR */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {/* Selector de Autoelevador Real */}
          <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-amber-400" />
              <span>Autoelevador a Operar</span>
            </label>
            <select
              value={selectedMachineId}
              onChange={e => setSelectedMachineId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-amber-500"
            >
              {machines.map(m => (
                <option key={m.id} value={m.id}>
                  {m.internalCode} — {m.brand} {m.model} ({m.type})
                </option>
              ))}
            </select>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>Horómetro actual:</span>
              <span className="font-mono font-bold text-amber-400">{selectedMachine.currentHours.toFixed(1)} hs</span>
            </div>
          </div>

          {/* Selector de Operador */}
          <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Conductor / Operador</span>
            </label>
            <select
              value={selectedOperatorId}
              onChange={e => setSelectedOperatorId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-indigo-500"
            >
              {availableOperators.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>Habilitación SRT 960:</span>
              <span className="font-semibold text-emerald-400">Vigente (Apto OK)</span>
            </div>
          </div>

          {/* Estado de Inspección */}
          <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Progreso Pre-Operacional
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-black text-white">{conformCount}/{preOpChecks.length}</span>
                <span className="text-xs text-slate-400">puntos OK</span>
              </div>
            </div>
            {nonConformCount > 0 && (
              <span className="px-2 py-1 rounded-lg text-xs font-bold bg-red-950 text-red-300 border border-red-800 animate-pulse">
                {nonConformCount} Falla(s)
              </span>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* NAVEGACIÓN ENTRE LAS 4 ETAPAS OBLIGATORIAS */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setCurrentStage('STAGE_1_OPERATOR_AUTH')}
            className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
              currentStage === 'STAGE_1_OPERATOR_AUTH'
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            <span>1. Operador & EPPs</span>
            {isOperatorEligible && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={() => setCurrentStage('STAGE_2_PRE_OP_CHECK')}
            className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
              currentStage === 'STAGE_2_PRE_OP_CHECK'
                ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30'
                : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            <span>2. Pre-Operacional</span>
            <span className="text-[10px] opacity-80">({conformCount}/{preOpChecks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStage('STAGE_3_OPERATIONAL_RULES')}
            className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
              currentStage === 'STAGE_3_OPERATIONAL_RULES'
                ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/30'
                : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            <span>3. Normas Planta</span>
            {rulesAcknowledged && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={() => setCurrentStage('STAGE_4_SHIFT_END')}
            className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
              currentStage === 'STAGE_4_SHIFT_END'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/30'
                : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
            }`}
          >
            <span>4. Cierre de Turno</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ETAPA 1: AUTORIZACIÓN DEL OPERADOR & EPPs */}
      {/* ==================================================================== */}
      {currentStage === 'STAGE_1_OPERATOR_AUTH' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Tarjeta de Credencial SRT 960/15 */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-black uppercase text-amber-300">
                    Credencial Habilitada (Art. 6)
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                  Res. SRT 960/15
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-indigo-300 font-black text-xl flex-shrink-0">
                  {activeOperator?.name ? activeOperator.name.charAt(0) : 'O'}
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="text-base font-bold text-white">{activeOperator?.name}</h3>
                  <p className="text-xs text-indigo-300 font-mono">{activeOperator?.email}</p>
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded-md">
                      Apto Médico: VIGENTE
                    </span>
                    <span className="text-[10px] font-bold text-blue-400 bg-blue-950/80 border border-blue-800 px-2 py-0.5 rounded-md">
                      Capacitación 10hs: APROBADA
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1.5">
                <div className="flex justify-between">
                  <span>Clases de Autoelevadores:</span>
                  <span className="font-semibold text-slate-200">Clase 1, Clase 4 (GLP), Clase 5</span>
                </div>
                <div className="flex justify-between">
                  <span>Equipo Asignado en Turno:</span>
                  <span className="font-semibold text-amber-400">{selectedMachine.internalCode} ({selectedMachine.brand} {selectedMachine.model})</span>
                </div>
              </div>
            </div>

            {/* Check de Equipos de Protección Personal (EPP) */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-xs font-black uppercase text-white flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-amber-400" />
                  <span>EPP Obligatorio Diario (Art. 16)</span>
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isPpeCompliant ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-red-950 text-red-300 border border-red-800'
                }`}>
                  {isPpeCompliant ? '4/4 Conforme' : 'Incompleto'}
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { key: 'calzadoSeguridad' as const, label: 'Calzado de Seguridad con Puntera de Acero', icon: '🥾' },
                  { key: 'chalecoReflectivo' as const, label: 'Chaleco o Ropa de Alta Visibilidad Reflectiva', icon: '🦺' },
                  { key: 'proteccionAuditiva' as const, label: 'Protección Auditiva (en zona ruidosa / planta)', icon: '🎧' },
                  { key: 'cascoSeguridad' as const, label: 'Casco de Seguridad (riesgo caída de objetos)', icon: '⛑️' }
                ].map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => togglePpe(item.key)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      ppeState[item.key]
                        ? 'bg-slate-950/80 border-emerald-500/50 text-white'
                        : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xs font-semibold flex items-center gap-2">
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs font-bold ${
                      ppeState[item.key] ? 'bg-emerald-600 text-white' : 'border border-slate-700'
                    }`}>
                      {ppeState[item.key] ? '✓' : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCurrentStage('STAGE_2_PRE_OP_CHECK')}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-600/25 transition-all"
            >
              <span>Continuar a Checklist Pre-Operacional</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ETAPA 2: CHECKLIST PRE-OPERACIONAL */}
      {/* ==================================================================== */}
      {currentStage === 'STAGE_2_PRE_OP_CHECK' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              {/* Selector Motor Apagado / En Marcha */}
              <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedEngineMode('ENGINE_OFF')}
                  className={`px-4 py-2 rounded-xl transition-all ${
                    selectedEngineMode === 'ENGINE_OFF'
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🛑 Con Motor Apagado
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEngineMode('ENGINE_RUNNING')}
                  className={`px-4 py-2 rounded-xl transition-all ${
                    selectedEngineMode === 'ENGINE_RUNNING'
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ⚡ Con Motor en Marcha
                </button>
              </div>

              <button
                type="button"
                onClick={handleQuickFillAllOk}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Marcar Todos Conformes</span>
              </button>
            </div>

            {/* Lista de Puntos */}
            <div className="space-y-2.5">
              {filteredChecks.map(check => {
                const isConform = check.status === 'CONFORME';
                const isNonConform = check.status === 'NO_CONFORME';

                return (
                  <div
                    key={check.id}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isNonConform
                        ? 'bg-red-950/30 border-red-500 shadow-lg shadow-red-950/30'
                        : isConform
                        ? 'bg-slate-950/80 border-slate-800'
                        : 'bg-slate-950/40 border-slate-800/80'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-white">{check.item}</h4>
                          {check.criticality === 'HIGH' && (
                            <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold bg-amber-950 text-amber-300 border border-amber-800 rounded">
                              Crítico
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{check.condition}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCheckStatus(check.id, 'CONFORME')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            isConform
                              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/30'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          ✓ Conforme
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCheckStatus(check.id, 'NO_CONFORME')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            isNonConform
                              ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/30 animate-pulse'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          ✕ No Conforme (LOTO)
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStage('STAGE_1_OPERATOR_AUTH')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
            >
              Volver a Operador
            </button>
            <button
              type="button"
              onClick={() => setCurrentStage('STAGE_3_OPERATIONAL_RULES')}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-600/25 transition-all"
            >
              <span>Continuar a Normas de Planta</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ETAPA 3: NORMAS OPERATIVAS Y VELOCIDADES */}
      {/* ==================================================================== */}
      {currentStage === 'STAGE_3_OPERATIONAL_RULES' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
              <span>Reglas Operativas Obligatorias en Planta (Res. SRT 960/15 Art. 11-15)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {SRT_OPERATIONAL_RULES.map((rule, i) => (
                <div key={i} className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-mono">
                      {i + 1}
                    </span>
                    <span>{rule.title}</span>
                  </div>
                  <p className="text-slate-400 text-[11px] pl-5">{rule.description}</p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center gap-3">
              <input
                type="checkbox"
                id="ackRules"
                checked={rulesAcknowledged}
                onChange={e => setRulesAcknowledged(e.target.checked)}
                className="w-5 h-5 rounded-lg border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="ackRules" className="text-xs font-bold text-slate-200 cursor-pointer">
                He leído y me comprometo a cumplir estrictamente las normas de circulación y capacidad de carga de planta.
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStage('STAGE_2_PRE_OP_CHECK')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
            >
              Volver a Pre-Op
            </button>
            <button
              type="button"
              disabled={!rulesAcknowledged}
              onClick={() => setCurrentStage('STAGE_4_SHIFT_END')}
              className="px-6 py-3 bg-blue-600 disabled:opacity-50 hover:bg-blue-500 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/25 transition-all"
            >
              <span>Continuar a Cierre de Turno</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ETAPA 4: CIERRE DE TURNO Y ESTACIONAMIENTO */}
      {/* ==================================================================== */}
      {currentStage === 'STAGE_4_SHIFT_END' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-800">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span>Procedimiento de Fin de Turno & Estacionamiento (Art. 19)</span>
            </h3>

            {/* Checklist de 4 pasos de estacionamiento */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {shiftEndProcedures.map(p => (
                <button
                  key={p.actionId}
                  type="button"
                  onClick={() => toggleProcedure(p.actionId)}
                  className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                    p.completed
                      ? 'bg-slate-950 border-emerald-500/60 text-white'
                      : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold">{p.requirement}</span>
                  <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs font-bold ${
                    p.completed ? 'bg-emerald-600 text-white' : 'border border-slate-700'
                  }`}>
                    {p.completed ? '✓' : ''}
                  </span>
                </button>
              ))}
            </div>

            {/* Control de Horómetros */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Horómetro Inicial (hs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={initialHorometer}
                  onChange={e => setInitialHorometer(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Horómetro Final (hs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={finalHorometer}
                  onChange={e => setFinalHorometer(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white"
                />
              </div>

              <div className="text-center flex flex-col justify-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Horas del Turno</span>
                <span className="text-base font-black font-mono text-emerald-400">
                  +{(finalHorometer - initialHorometer).toFixed(1)} hs
                </span>
              </div>
            </div>

            {/* Firma del Operador */}
            <div className="pt-2">
              <label className="text-xs font-bold text-slate-300 uppercase block mb-1.5">
                Firma Digital del Operador (Cierre de Declaración Jurada)
              </label>
              <SignaturePad
                onSave={dataUrl => setShiftSignature(dataUrl)}
                onClear={() => setShiftSignature('')}
              />
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStage('STAGE_3_OPERATIONAL_RULES')}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
              >
                Volver a Normas
              </button>

              <button
                type="button"
                onClick={handleFinishShift}
                className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black shadow-xl shadow-emerald-600/30 flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Registrar Inspección Diaria SRT 960</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal LOTO de Inmovilización */}
      <LockoutTagoutModal
        isOpen={isLotoModalOpen}
        lotoState={lotoState}
        onClose={() => setIsLotoModalOpen(false)}
        onConfirmLoto={confirmed => {
          setLotoState(confirmed);
          setIsLotoModalOpen(false);
        }}
      />
    </div>
  );
};
