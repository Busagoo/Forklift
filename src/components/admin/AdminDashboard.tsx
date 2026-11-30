'use client';

import React, { useState, useEffect } from 'react';
import { 
  Machine, 
  WorkOrder, 
  Part, 
  User, 
  WorkOrderType, 
  WorkOrderPriority 
} from '../../types/gmao';
import { KpiCards } from './KpiCards';
import { FleetTable } from './FleetTable';
import { QuickOtModal } from './QuickOtModal';
import { ExcelExportService } from '../../services/excelExportService';
import { DataService } from '../../services/dataService';
import { CompanyShiftChecklistSubmission } from '../../types/companyChecklist';
import { CompanyChecklistHistoryModal } from '../checklist/CompanyChecklistHistoryModal';
import { useAuth } from '../../context/AuthContext';
import { 
  Truck, 
  Plus, 
  Wrench, 
  Layers, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  Smartphone,
  Calendar,
  BarChart3,
  FileSpreadsheet,
  Settings,
  Trash2,
  History,
  ClipboardCheck,
  Users
} from 'lucide-react';

interface AdminDashboardProps {
  initialMachines: Machine[];
  initialWorkOrders: WorkOrder[];
  technicians: User[];
  partsCatalog: Part[];
  companySubmissions?: CompanyShiftChecklistSubmission[];
  currentUser?: User | null;
  onSwitchToTechView?: (workOrder: WorkOrder) => void;
  onNavigateToAdmin?: () => void;
  onNavigateToChecklist?: () => void;
  onNavigateToTeam?: () => void;
  onDataChanged?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialMachines,
  initialWorkOrders,
  technicians,
  partsCatalog,
  companySubmissions,
  currentUser,
  onSwitchToTechView,
  onNavigateToAdmin,
  onNavigateToChecklist,
  onNavigateToTeam,
  onDataChanged
}) => {
  const { currentCompany } = useAuth();
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const isOperator = currentUser?.role === 'OPERADOR';
  const isAdmin = currentUser?.role === 'ADMIN' || (currentUser?.role as string) === 'SUPERADMIN';
  const canDispatch = isAdmin || currentUser?.role === 'COORDINADOR';
  const [machines, setMachines] = useState<Machine[]>(initialMachines);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [selectedOtIds, setSelectedOtIds] = useState<string[]>([]);
  const [isQuickOtModalOpen, setIsQuickOtModalOpen] = useState(false);
  const [selectedMachineForOt, setSelectedMachineForOt] = useState<string | undefined>(undefined);

  // Sincronizar cuando las props cambian
  useEffect(() => {
    setMachines(initialMachines);
  }, [initialMachines]);

  useEffect(() => {
    setWorkOrders(initialWorkOrders);
  }, [initialWorkOrders]);

  // Abrir modal de OT rápida
  const handleOpenQuickOt = (machineId?: string) => {
    setSelectedMachineForOt(machineId);
    setIsQuickOtModalOpen(true);
  };

  // Crear nueva OT
  const handleCreateWorkOrder = async (otData: {
    machineId: string;
    technicianId?: string;
    type: WorkOrderType;
    priority: WorkOrderPriority;
    reportedIssue: string;
    hoursAtService: number;
    completeImmediately?: boolean;
  }) => {
    DataService.saveWorkOrder({
      companyId: currentCompany.id,
      machineId: otData.machineId,
      technicianId: otData.technicianId,
      type: otData.type,
      priority: otData.priority,
      status: otData.completeImmediately ? 'FINALIZADA' : otData.technicianId ? 'ASIGNADA' : 'PENDIENTE',
      reportedIssue: otData.reportedIssue,
      hoursAtService: otData.hoursAtService
    });

    if (onDataChanged) {
      onDataChanged();
    } else {
      setWorkOrders(DataService.getWorkOrders());
      setMachines(DataService.getMachines());
    }
  };

  const handleDeleteWorkOrder = (woId: string) => {
    if (confirm('¿Está seguro de que desea descartar/eliminar esta orden de trabajo?')) {
      DataService.deleteWorkOrder(woId);
      setSelectedOtIds(prev => prev.filter(id => id !== woId));
      if (onDataChanged) {
        onDataChanged();
      } else {
        setWorkOrders(DataService.getWorkOrders());
        setMachines(DataService.getMachines());
      }
    }
  };

  const toggleSelectOt = (woId: string) => {
    setSelectedOtIds(prev =>
      prev.includes(woId) ? prev.filter(id => id !== woId) : [...prev, woId]
    );
  };

  const toggleSelectAllOts = () => {
    if (selectedOtIds.length === workOrders.length) {
      setSelectedOtIds([]);
    } else {
      setSelectedOtIds(workOrders.map(wo => wo.id));
    }
  };

  const handleDeleteSelectedOts = () => {
    if (selectedOtIds.length === 0) return;
    if (confirm(`¿Está seguro de que desea eliminar ${selectedOtIds.length} órdenes de trabajo seleccionadas?`)) {
      selectedOtIds.forEach(id => DataService.deleteWorkOrder(id));
      setSelectedOtIds([]);
      if (onDataChanged) {
        onDataChanged();
      } else {
        setWorkOrders(DataService.getWorkOrders());
        setMachines(DataService.getMachines());
      }
    }
  };

  return (
    <div className="bg-slate-950 font-sans text-slate-100">
      {/* ---------------------------------------------------- */}
      {/* CONTENEDOR PRINCIPAL MOBILE-FIRST (SIN BARRA DUPLICADA) */}
      {/* ---------------------------------------------------- */}
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Cabecera limpia y acciones rápidas táctiles */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
                {currentCompany?.name || 'Panel de Control'}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Horómetros, vencimientos preventivos y órdenes de trabajo
              </p>
            </div>

            {isOperator && (
              <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-700 w-fit">
                Vista Consulta de Flota
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {onNavigateToChecklist && (
              <button
                type="button"
                onClick={onNavigateToChecklist}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-md shadow-amber-500/20 transition-all active:scale-95"
              >
                <ClipboardCheck className="w-4 h-4 flex-shrink-0" />
                <span>Planilla Turno</span>
              </button>
            )}

            {canDispatch && (
              <button
                type="button"
                onClick={() => handleOpenQuickOt()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/25 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 flex-shrink-0" />
                <span>Nueva OT</span>
              </button>
            )}

            {isAdmin && onNavigateToTeam && (
              <button
                type="button"
                onClick={onNavigateToTeam}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
              >
                <Users className="w-4 h-4 flex-shrink-0" />
                <span>Mi Equipo</span>
              </button>
            )}

            {isAdmin && onNavigateToAdmin && (
              <button
                type="button"
                onClick={onNavigateToAdmin}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-purple-600/25 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
              >
                <Settings className="w-4 h-4 flex-shrink-0" />
                <span>Flota y Plantas</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsHistoryModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
              title="Auditar historial de checklists de turno"
            >
              <History className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>Historial ({companySubmissions?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => ExcelExportService.exportFullGmaoReport(machines, workOrders, partsCatalog, companySubmissions)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </div>

        {/* Métricas KPI */}
        <KpiCards machines={machines} workOrders={workOrders} />

        {/* Grilla Principal: Flota y OTs Activas */}
        <div className="space-y-6">
          {/* Sección de Flota de Autoelevadores */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-400 flex-shrink-0" />
                  <span>Monitoreo de Flota y Vencimientos</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Control en tiempo real de intervalos de service (250 / 500 / 1.000 / 2.000 hs)
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-300 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 w-fit">
                {machines.length} {machines.length === 1 ? 'Unidad en Flota' : 'Unidades en Flota'}
              </span>
            </div>

            <FleetTable
              machines={machines}
              onOpenQuickOt={handleOpenQuickOt}
              onAddNewMachine={isAdmin ? onNavigateToAdmin : undefined}
              canCreateOt={canDispatch}
            />
          </div>

          {/* Sección de Órdenes de Trabajo en Curso */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-indigo-600" />
                  <span>Órdenes de Trabajo en Curso & Despacho</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Seguimiento de intervenciones técnicas en planta y taller
                </p>
              </div>
              {isAdmin && workOrders.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSelectAllOts}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    {selectedOtIds.length === workOrders.length ? 'Deseleccionar todas' : 'Seleccionar todas'}
                  </button>
                  {selectedOtIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDeleteSelectedOts}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar ({selectedOtIds.length})</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {workOrders.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-50/50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                <Wrench className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  No hay órdenes de trabajo abiertas en este momento
                </div>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                  La flota no registra mantenimientos correctivos pendientes. Puede despachar una OT preventiva cuando lo requiera.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workOrders.map(wo => {
                  const isUrgent = wo.priority === 'URGENTE_MAQUINA_PARADA';

                  return (
                    <div
                      key={wo.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        isUrgent
                          ? 'border-red-300 dark:border-red-900/60 bg-red-50/30 dark:bg-red-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            {isAdmin && (
                              <input
                                type="checkbox"
                                checked={selectedOtIds.includes(wo.id)}
                                onChange={() => toggleSelectOt(wo.id)}
                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                title="Seleccionar OT para eliminar"
                              />
                            )}
                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                              OT #{wo.otNumber}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteWorkOrder(wo.id)}
                                className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                title="Eliminar/descartar orden de trabajo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isUrgent
                                ? 'bg-red-600 text-white animate-pulse'
                                : wo.priority === 'ALTA'
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {wo.priority}
                          </span>
                        </div>

                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {wo.machine?.internalCode || 'Sin equipo'} • {wo.machine?.brand || ''} {wo.machine?.model || ''}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {wo.machine?.client?.name || 'Base Propia'}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                          {wo.reportedIssue}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                            Técnico Asignado
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {wo.technician?.name || '⚠️ Sin asignar'}
                          </span>
                        </div>

                        {onSwitchToTechView && (
                          <button
                            type="button"
                            onClick={() => onSwitchToTechView(wo)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-bold transition-all active:scale-95"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>Ver en Mobile</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Apertura Rápida de OT */}
      <QuickOtModal
        isOpen={isQuickOtModalOpen}
        onClose={() => setIsQuickOtModalOpen(false)}
        machines={machines}
        technicians={technicians}
        preselectedMachineId={selectedMachineForOt}
        onCreateWorkOrder={handleCreateWorkOrder}
      />

      {/* Modal de Historial y Auditoría de Checklists */}
      <CompanyChecklistHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        submissions={companySubmissions || []}
        machines={machines}
        company={currentCompany}
      />
    </div>
  );
};
