'use client';

// ==============================================================================
// TUTORIAL DE USO PASO A PASO (PRIMERA VEZ + BOTÓN EN BARRA SUPERIOR)
// ==============================================================================

import React, { useState } from 'react';
import {
  X,
  BookOpen,
  ClipboardCheck,
  Wrench,
  ShieldAlert,
  FileSpreadsheet,
  Users,
  ArrowRight,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';

interface TutorialGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    badge: 'Paso 1 · Configuración Inicial',
    title: 'Cargá tu Flota, Plantas y Operadores',
    icon: Users,
    color: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    description:
      'Desde las pestañas "Administrar" y "Equipo" podés dar de alta tus autoelevadores, imprimir los stickers QR para pegar en cada máquina y crear cuentas para tus operadores, coordinadores y técnicos mecánicos.'
  },
  {
    badge: 'Paso 2 · Operación Diaria por Turno',
    title: 'Planilla Diaria de 23 Puntos + Firma',
    icon: ClipboardCheck,
    color: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    description:
      'Al iniciar el turno, el operador elige el equipo (o escanea su QR), completa la planilla de 23 puntos, carga el horómetro inicial/final y firma en rojo con el dedo o mouse. El sistema actualiza automáticamente las horas de la máquina.'
  },
  {
    badge: 'Paso 3 · Fallas Críticas y Bloqueo LOTO',
    title: '¿Qué pasa después si hay una falla?',
    icon: ShieldAlert,
    color: 'text-red-400 bg-red-500/15 border-red-500/30',
    description:
      'Si el operador marca una falla grave (ej. frenos, fuga hidráulica, matafuego sin carga), la app bloquea el equipo con tarjeta LOTO ("Fuera de Servicio") y genera automáticamente una Orden de Trabajo urgente en "Órdenes de Trabajo en Curso & Despacho".'
  },
  {
    badge: 'Paso 4 · Taller y Service Preventivo',
    title: 'Atender OTs y Adelantar el Próximo Service',
    icon: Wrench,
    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    description:
      'En "Taller / OTs" el técnico toma la orden, imputa repuestos y la finaliza para devolver el equipo a OPERATIVO. Para equipos próximos a service (ej. 12.480 / 12.500 hs), tocá "+ OT" en la tabla y tildá "Registrar Service Preventivo ya realizado" para sumar el intervalo (+250/+500 hs) automáticamente.'
  },
  {
    badge: 'Paso 5 · Auditoría y Excel Oficial',
    title: 'Exportá la Planilla Check.xls con 1 Clic',
    icon: FileSpreadsheet,
    color: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
    description:
      'Tocá "Excel" arriba a la derecha (o "Descargar Excel" desde el historial de planillas) para bajar el formato Check.xls relleno con las casillas marcadas en naranja, aclaración ampliada, observaciones y la firma roja incrustada.'
  }
];

export const TutorialGuideModal: React.FC<TutorialGuideModalProps> = ({ isOpen, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);

  if (!isOpen) return null;

  const current = TUTORIAL_STEPS[stepIdx];
  const Icon = current.icon;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-black text-white">Guía Rápida de Uso · ForkLift</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Cerrar tutorial"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de progreso */}
        <div className="flex items-center gap-1.5">
          {TUTORIAL_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                idx <= stepIdx ? 'bg-sky-500' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Contenido del paso */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center flex-shrink-0 ${current.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-400">
                {current.badge}
              </span>
              <h4 className="text-base font-black text-white leading-snug">{current.title}</h4>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{current.description}</p>
        </div>

        {/* Navegación */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx(prev => Math.max(0, prev - 1))}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <span className="text-[11px] font-bold text-slate-500">
            {stepIdx + 1} / {TUTORIAL_STEPS.length}
          </span>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setStepIdx(prev => Math.min(TUTORIAL_STEPS.length - 1, prev + 1))}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all"
            >
              <span>Siguiente</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>¡Entendido, empezar!</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
