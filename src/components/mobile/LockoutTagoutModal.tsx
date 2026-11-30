'use client';

import React, { useState } from 'react';
import { LockoutTagoutState } from '../../types/srt960';
import { 
  AlertOctagon, 
  Lock, 
  Key, 
  ShieldAlert, 
  FileWarning, 
  Check, 
  X,
  ExternalLink 
} from 'lucide-react';

interface LockoutTagoutModalProps {
  isOpen: boolean;
  lotoState: LockoutTagoutState;
  onClose: () => void;
  onConfirmLoto: (updatedState: LockoutTagoutState) => void;
}

export const LockoutTagoutModal: React.FC<LockoutTagoutModalProps> = ({
  isOpen,
  lotoState,
  onClose,
  onConfirmLoto
}) => {
  const [steps, setSteps] = useState(lotoState.stepsCompleted);

  if (!isOpen) return null;

  const toggleStep = (key: keyof typeof steps) => {
    setSteps(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const allCompleted = Object.values(steps).every(Boolean);

  const handleConfirm = () => {
    onConfirmLoto({
      ...lotoState,
      stepsCompleted: steps
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border-2 border-red-600 rounded-3xl max-w-sm w-full p-5 shadow-2xl text-white relative overflow-hidden">
        {/* Franja de peligro rayada diagonal */}
        <div className="absolute top-0 left-0 right-0 h-3 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_12px,#000_12px,#000_24px)]" />

        {/* Encabezado LOTO */}
        <div className="pt-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-500">
            <div className="p-2 bg-red-950/80 rounded-2xl border border-red-800">
              <AlertOctagon className="w-6 h-6 animate-pulse text-red-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-red-400 block">
                PROCEDIMIENTO DE SEGURIDAD CRÍTICO
              </span>
              <h2 className="text-base font-black tracking-tight text-white">
                EQUIPO FUERA DE SERVICIO
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tarjeta Tarjeteo Industrial (Simulación Tarjeta Física) */}
        <div className="mt-4 p-3.5 bg-gradient-to-br from-red-950 to-slate-950 rounded-2xl border border-red-700/60 shadow-inner">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-red-900/60">
            <span className="font-mono font-bold text-red-300">
              TAG #{lotoState.tagNumber}
            </span>
            <span className="text-[10px] font-semibold bg-red-600/30 text-red-300 px-2 py-0.5 rounded-full border border-red-600/50">
              Res. SRT 960/15
            </span>
          </div>

          <div className="mt-2.5 space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span className="text-[10px] text-slate-400">Equipo:</span>
              <span className="font-bold font-mono text-white">{lotoState.machineCode}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-[10px] text-slate-400">Operador:</span>
              <span className="font-medium text-white">{lotoState.operatorName}</span>
            </div>
            <div className="mt-2 pt-2 border-t border-red-900/40">
              <span className="text-[10px] text-red-400 font-bold block uppercase">
                Motivo de Inmovilización:
              </span>
              <p className="text-xs text-red-200 mt-0.5 font-medium leading-snug">
                {lotoState.reason}
              </p>
            </div>
          </div>
        </div>

        {/* Pasos Obligatorios del Protocolo de Bloqueo */}
        <div className="mt-4 space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Protocolo de Inmovilización Obligatorio:
          </span>

          <button
            type="button"
            onClick={() => toggleStep('stopEquipmentImmediately')}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
              steps.stopEquipmentImmediately
                ? 'bg-red-950/40 border-red-600 text-white'
                : 'bg-slate-800/60 border-slate-700 text-slate-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
              steps.stopEquipmentImmediately ? 'bg-red-600 text-white' : 'border border-slate-600'
            }`}>
              {steps.stopEquipmentImmediately && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="font-medium">1. Detener motor y bajar horquillas a nivel cero</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStep('applyOutOfServiceTag')}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
              steps.applyOutOfServiceTag
                ? 'bg-red-950/40 border-red-600 text-white'
                : 'bg-slate-800/60 border-slate-700 text-slate-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
              steps.applyOutOfServiceTag ? 'bg-red-600 text-white' : 'border border-slate-600'
            }`}>
              {steps.applyOutOfServiceTag && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="font-medium">2. Colocar tarjeta física "FUERA DE SERVICIO" en volante</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStep('removeKeyAndDepositSafety')}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
              steps.removeKeyAndDepositSafety
                ? 'bg-red-950/40 border-red-600 text-white'
                : 'bg-slate-800/60 border-slate-700 text-slate-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
              steps.removeKeyAndDepositSafety ? 'bg-red-600 text-white' : 'border border-slate-600'
            }`}>
              {steps.removeKeyAndDepositSafety && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="font-medium">3. Retirar llave y entregar a Higiene y Seguridad / Taller</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStep('logMaintenanceTicket')}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
              steps.logMaintenanceTicket
                ? 'bg-red-950/40 border-red-600 text-white'
                : 'bg-slate-800/60 border-slate-700 text-slate-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
              steps.logMaintenanceTicket ? 'bg-red-600 text-white' : 'border border-slate-600'
            }`}>
              {steps.logMaintenanceTicket && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="font-medium">4. Generar Ticket de Auxilio Urgente en GMAO</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStep('preventStartupUntilRelease')}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
              steps.preventStartupUntilRelease
                ? 'bg-red-950/40 border-red-600 text-white'
                : 'bg-slate-800/60 border-slate-700 text-slate-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${
              steps.preventStartupUntilRelease ? 'bg-red-600 text-white' : 'border border-slate-600'
            }`}>
              {steps.preventStartupUntilRelease && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="font-medium">5. Prohibir arranque hasta liberación escrita por técnico</span>
          </button>
        </div>

        {/* Botón de Confirmación y Bloqueo */}
        <div className="mt-5">
          <button
            type="button"
            disabled={!allCompleted}
            onClick={handleConfirm}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-900/50 flex items-center justify-center gap-2 transition-all disabled:opacity-40"
          >
            <Lock className="w-4 h-4" />
            <span>CONFIRMAR BLOQUEO Y ASENTAR EN SISTEMA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
