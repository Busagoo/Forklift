'use client';

import React from 'react';
import { Machine, WorkOrder } from '../../types/gmao';
import { 
  CheckCircle2, 
  AlertOctagon, 
  Clock, 
  Wrench, 
  TrendingUp, 
  Activity,
  AlertTriangle 
} from 'lucide-react';

interface KpiCardsProps {
  machines: Machine[];
  workOrders: WorkOrder[];
}

export const KpiCards: React.FC<KpiCardsProps> = ({ machines, workOrders }) => {
  const totalMachines = machines.length;
  const operativeMachines = machines.filter(m => m.status === 'OPERATIVO').length;
  const stoppedMachines = machines.filter(m => m.status === 'EN_REPARACION').length;
  const inactiveMachines = machines.filter(m => m.status === 'INACTIVO').length;

  const fleetAvailabilityRate = totalMachines > 0 
    ? ((operativeMachines / totalMachines) * 100).toFixed(1) 
    : '0';

  // Contar servicios vencidos y próximos
  let overdueServices = 0;
  let upcomingServices = 0;

  machines.forEach(m => {
    m.maintenancePlans?.forEach(plan => {
      if (!plan.isActive) return;
      const remaining = plan.nextDueHours - m.currentHours;
      if (remaining <= 0) {
        overdueServices++;
      } else if (remaining <= (plan.toleranceHours ?? 30)) {
        upcomingServices++;
      }
    });
  });

  const openWorkOrders = workOrders.filter(
    wo => wo.status === 'PENDIENTE' || wo.status === 'ASIGNADA' || wo.status === 'EN_CURSO'
  );

  const urgentWorkOrders = openWorkOrders.filter(
    wo => wo.priority === 'URGENTE_MAQUINA_PARADA' || wo.priority === 'ALTA'
  );

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* ---------------------------------------------------- */}
      {/* CARD 1: DISPONIBILIDAD DE FLOTA */}
      {/* ---------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider leading-tight">
            Disponibilidad
          </span>
          <span className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 rounded-xl flex-shrink-0">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {fleetAvailabilityRate}%
          </span>
          <span className="text-[11px] sm:text-xs text-emerald-500 font-semibold flex items-center gap-0.5">
            <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            {operativeMachines}/{totalMachines}
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs text-slate-400">
          <span className="inline-flex items-center gap-1 text-red-500 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            {stoppedMachines} Paradas
          </span>
          <span className="hidden sm:inline">•</span>
          <span>{inactiveMachines} Inactivas</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2.5 sm:mt-3 overflow-hidden">
          <div
            className="bg-emerald-500 h-1.5 rounded-full"
            style={{ width: `${fleetAvailabilityRate}%` }}
          />
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* CARD 2: SERVICES VENCIDOS (BANDERA ROJA) */}
      {/* ---------------------------------------------------- */}
      <div className={`rounded-2xl p-3.5 sm:p-5 border shadow-sm relative overflow-hidden transition-all ${
        overdueServices > 0 
          ? 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50' 
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      }`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider leading-tight">
            Vencidos
          </span>
          <span className={`p-2 rounded-xl flex-shrink-0 ${
            overdueServices > 0 ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-400'
          }`}>
            <AlertOctagon className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
          <span className={`text-2xl sm:text-3xl font-black ${
            overdueServices > 0 ? 'text-red-500' : 'text-slate-900 dark:text-white'
          }`}>
            {overdueServices}
          </span>
          <span className="text-[10px] sm:text-xs font-bold text-red-500 uppercase">
            {overdueServices === 1 ? 'Vencida' : 'Vencidas'}
          </span>
        </div>
        <p className="mt-2 sm:mt-3 text-[10px] sm:text-xs text-slate-400 leading-snug">
          Superaron el límite de horas sin service.
        </p>
      </div>

      {/* ---------------------------------------------------- */}
      {/* CARD 3: PRÓXIMOS A VENCER (VENTANA <= 30 HS) */}
      {/* ---------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider leading-tight">
            Por Vencer
          </span>
          <span className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-500 rounded-xl flex-shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {upcomingServices}
          </span>
          <span className="text-[10px] sm:text-xs font-semibold text-amber-500">
            ≤ 30 hs
          </span>
        </div>
        <p className="mt-2 sm:mt-3 text-[10px] sm:text-xs text-slate-400 leading-snug">
          Equipos próximos a service preventivo.
        </p>
      </div>

      {/* ---------------------------------------------------- */}
      {/* CARD 4: ÓRDENES DE TRABAJO ACTIVAS */}
      {/* ---------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider leading-tight">
            OTs Activas
          </span>
          <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-xl flex-shrink-0">
            <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {openWorkOrders.length}
          </span>
          <span className="text-[10px] sm:text-xs text-indigo-400 font-semibold">
            {urgentWorkOrders.length} urgentes
          </span>
        </div>
        <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-x-2 text-[10px] sm:text-xs text-slate-400">
          <span>{workOrders.filter(w => w.status === 'EN_CURSO').length} curso</span>
          <span>•</span>
          <span>{workOrders.filter(w => w.status === 'PENDIENTE').length} pend.</span>
        </div>
      </div>
    </div>
  );
};
