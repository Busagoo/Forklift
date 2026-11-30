'use client';

import React, { useState, useEffect } from 'react';
import { 
  Machine, 
  User, 
  WorkOrderType, 
  WorkOrderPriority, 
  WorkOrderStatus 
} from '../../types/gmao';
import { X, Wrench, AlertTriangle, Send, CheckCircle2 } from 'lucide-react';

interface QuickOtModalProps {
  isOpen: boolean;
  onClose: () => void;
  machines: Machine[];
  technicians: User[];
  preselectedMachineId?: string;
  onCreateWorkOrder: (otData: {
    machineId: string;
    technicianId?: string;
    type: WorkOrderType;
    priority: WorkOrderPriority;
    reportedIssue: string;
    hoursAtService: number;
    completeImmediately?: boolean;
  }) => Promise<void>;
}

export const QuickOtModal: React.FC<QuickOtModalProps> = ({
  isOpen,
  onClose,
  machines,
  technicians,
  preselectedMachineId,
  onCreateWorkOrder
}) => {
  const [machineId, setMachineId] = useState<string>(preselectedMachineId || machines[0]?.id || '');
  const [technicianId, setTechnicianId] = useState<string>('');
  const [type, setType] = useState<WorkOrderType>('PREVENTIVO');
  const [priority, setPriority] = useState<WorkOrderPriority>('MEDIA');
  const [reportedIssue, setReportedIssue] = useState<string>('');
  const [completeImmediately, setCompleteImmediately] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedMachineId) {
      setMachineId(preselectedMachineId);
    }
  }, [preselectedMachineId, isOpen]);

  if (!isOpen) return null;

  const selectedMachine = machines.find(m => m.id === machineId);
  const mainPlan = selectedMachine?.maintenancePlans?.[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineId) {
      alert('Seleccione un autoelevador de la flota.');
      return;
    }
    if (!reportedIssue.trim()) {
      alert('Ingrese una descripción del problema o trabajo a realizar.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onCreateWorkOrder({
        machineId,
        technicianId: technicianId || undefined,
        type,
        priority,
        reportedIssue,
        hoursAtService: selectedMachine?.currentHours || 0,
        completeImmediately: type === 'PREVENTIVO' && completeImmediately
      });
      setReportedIssue('');
      setCompleteImmediately(false);
      onClose();
    } catch (err: any) {
      alert(`Error al generar OT: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-xl">
              <Wrench className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Despachar Orden de Trabajo Rápida
              </h2>
              <p className="text-xs text-slate-500">
                Apertura inmediata de intervención técnica en flota
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Selector de Autoelevador */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Autoelevador / Máquina
            </label>
            <select
              value={machineId}
              onChange={e => setMachineId(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
            >
              {machines.map(m => (
                <option key={m.id} value={m.id}>
                  [{m.internalCode}] {m.brand} {m.model} - {m.client?.name || 'En Base'} ({m.currentHours.toFixed(1)} hs)
                </option>
              ))}
            </select>
          </div>

          {/* Tipo de Intervención y Prioridad */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Tipo de Servicio
              </label>
              <select
                value={type}
                onChange={e => {
                  const val = e.target.value as WorkOrderType;
                  setType(val);
                  if (val === 'AUXILIO') setPriority('URGENTE_MAQUINA_PARADA');
                }}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="PREVENTIVO">Preventivo (Programado)</option>
                <option value="CORRECTIVO">Correctivo (Falla en planta)</option>
                <option value="AUXILIO">Auxilio de Urgencia</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Nivel de Prioridad
              </label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as WorkOrderPriority)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              >
                <option value="BAJA">Baja</option>
                <option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option>
                <option value="URGENTE_MAQUINA_PARADA">🚨 Urgente (Máquina Parada)</option>
              </select>
            </div>
          </div>

          {/* Asignación de Técnico */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Asignar Técnico de Campo
            </label>
            <select
              value={technicianId}
              onChange={e => setTechnicianId(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="">-- Sin asignar (Queda en cola de despacho) --</option>
              {technicians.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Motivo o Falla Reportada */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Motivo del Despacho / Falla Reportada
            </label>
            <textarea
              rows={3}
              value={reportedIssue}
              onChange={e => setReportedIssue(e.target.value)}
              placeholder="Ej: Service de 500 horas / Cilindro de inclinación pierde aceite en planta / Equipo no arranca..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Opción directa para adelantar el próximo service preventivo */}
          {type === 'PREVENTIVO' && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={completeImmediately}
                onChange={e => {
                  setCompleteImmediately(e.target.checked);
                  if (e.target.checked && !reportedIssue.trim()) {
                    setReportedIssue(`Service preventivo ejecutado (${mainPlan?.intervalHours || 250} hs)`);
                  }
                }}
                className="mt-0.5 rounded border-emerald-500 text-emerald-600 focus:ring-emerald-500"
              />
              <div className="text-xs">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Registrar Service Preventivo ya realizado</span>
                </div>
                <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                  Finaliza la OT automáticamente y actualiza el próximo service a{' '}
                  <strong>
                    {((selectedMachine?.currentHours || 0) + (mainPlan?.intervalHours || 250)).toFixed(0)} hs
                  </strong>{' '}
                  (+{mainPlan?.intervalHours || 250} hs).
                </p>
              </div>
            </label>
          )}

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Despachar OT</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
