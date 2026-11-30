'use client';

import React, { useState, useMemo } from 'react';
import { Machine, MachineStatus } from '../../types/gmao';
import { ForkliftQrPrintModal } from '../checklist/ForkliftQrPrintModal';
import { useAuth } from '../../context/AuthContext';
import { 
  Search, 
  Filter, 
  Wrench, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Fuel, 
  Zap, 
  Flame, 
  ChevronRight,
  Plus,
  Truck,
  QrCode
} from 'lucide-react';

interface FleetTableProps {
  machines: Machine[];
  onOpenQuickOt: (machineId: string) => void;
  onUpdateHorometerClick?: (machine: Machine) => void;
  onAddNewMachine?: () => void;
  canCreateOt?: boolean;
}

export const FleetTable: React.FC<FleetTableProps> = ({
  machines,
  onOpenQuickOt,
  onUpdateHorometerClick,
  onAddNewMachine,
  canCreateOt = true
}) => {
  const { currentCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [selectedMachineForQr, setSelectedMachineForQr] = useState<Machine | null>(null);

  // Obtener lista única de clientes para el selector de filtro
  const uniqueClients = useMemo(() => {
    const map = new Map<string, string>();
    machines.forEach(m => {
      if (m.client) map.set(m.client.id, m.client.name);
    });
    return Array.from(map.entries());
  }, [machines]);

  // Filtrado de máquinas
  const filteredMachines = useMemo(() => {
    return machines.filter(machine => {
      const matchesSearch =
        machine.internalCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        machine.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        machine.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        machine.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (machine.client?.name || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || machine.status === statusFilter;
      const matchesClient = clientFilter === 'ALL' || machine.clientId === clientFilter;

      return matchesSearch && matchesStatus && matchesClient;
    });
  }, [machines, searchTerm, statusFilter, clientFilter]);

  // Renderizar ícono de combustible/motor
  const renderFuelIcon = (type: string) => {
    switch (type) {
      case 'ELECTRICO':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded">
            <Zap className="w-3 h-3" /> Eléctrico
          </span>
        );
      case 'COMBUSTION_GLP':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
            <Flame className="w-3 h-3" /> Gas GLP
          </span>
        );
      case 'DIESEL':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded">
            <Fuel className="w-3 h-3" /> Diésel
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* ---------------------------------------------------- */}
      {/* BARRA DE FILTROS Y BÚSQUEDA (MOBILE-FIRST SIN DESBORDE) */}
      {/* ---------------------------------------------------- */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="relative w-full md:flex-1 md:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar código, serie, marca o planta..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 md:flex items-center gap-2 w-full md:w-auto">
          {/* Filtro por Estado */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block flex-shrink-0" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 truncate"
            >
              <option value="ALL">Todos los estados</option>
              <option value="OPERATIVO">🟢 Operativos</option>
              <option value="EN_REPARACION">🔴 Parados / Falla</option>
              <option value="INACTIVO">⚪ Inactivos</option>
            </select>
          </div>

          {/* Filtro por Planta / Sede */}
          <select
            value={clientFilter}
            onChange={e => setClientFilter(e.target.value)}
            className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 truncate"
          >
            <option value="ALL">Todas las plantas</option>
            {uniqueClients.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* VISTA MÓVIL EN TARJETAS (CERO TABLAS / CERO DESLIZAMIENTO HORIZONTAL) */}
      {/* ---------------------------------------------------- */}
      <div className="md:hidden p-3 space-y-3">
        {machines.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 text-amber-400 mx-auto flex items-center justify-center">
              <Truck className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-200">
              Ningún autoelevador registrado en la flota
            </div>
            <p className="text-xs text-slate-400">
              Todavía no tenés unidades cargadas. Registrá tu primer equipo para monitorear horómetros y turnos.
            </p>
            {onAddNewMachine && canCreateOt && (
              <button
                type="button"
                onClick={onAddNewMachine}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-amber-600/30 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Primer Autoelevador</span>
              </button>
            )}
          </div>
        ) : filteredMachines.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No se encontraron autoelevadores con los criterios seleccionados.
          </div>
        ) : (
          filteredMachines.map(machine => {
            const mainPlan = machine.maintenancePlans?.[0];
            let serviceStatus: 'OPTIMO' | 'PROXIMO' | 'VENCIDO' = 'OPTIMO';
            let remainingHours = 0;
            let progressPercent = 0;

            if (mainPlan) {
              remainingHours = mainPlan.nextDueHours - machine.currentHours;
              const completedInCycle = machine.currentHours - mainPlan.lastServiceHours;
              progressPercent = Math.min(100, Math.max(0, (completedInCycle / mainPlan.intervalHours) * 100));

              if (remainingHours <= 0) {
                serviceStatus = 'VENCIDO';
              } else if (remainingHours <= (mainPlan.toleranceHours ?? 30)) {
                serviceStatus = 'PROXIMO';
              }
            }

            return (
              <div
                key={machine.id}
                className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-3"
              >
                {/* Fila 1: Código, Modelo y Estado */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 bg-indigo-950/70 text-indigo-300 rounded-lg border border-indigo-800/60 font-mono text-xs font-black">
                        {machine.internalCode}
                      </span>
                      <span className="text-sm font-bold text-white truncate">
                        {machine.brand} {machine.model}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                      {renderFuelIcon(machine.type)}
                      <span>{machine.capacityKg} kg</span>
                      <span>·</span>
                      <span className="font-mono">Serie {machine.serialNumber}</span>
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    {machine.status === 'OPERATIVO' && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/50 font-bold text-[10px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Operativo
                      </span>
                    )}
                    {machine.status === 'EN_REPARACION' && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-950/60 text-red-300 border border-red-800/60 font-bold text-[10px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Parado
                      </span>
                    )}
                    {machine.status === 'INACTIVO' && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-800 text-slate-400 font-bold text-[10px]">
                        Inactivo
                      </span>
                    )}
                  </div>
                </div>

                {/* Fila 2: Planta y Horómetro / Service */}
                <div className="bg-slate-900 rounded-xl p-3 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 truncate">
                      {machine.client?.name || 'Base Central'}
                    </span>
                    <span className="font-mono font-black text-white flex-shrink-0">
                      {machine.currentHours.toFixed(1)} hs
                    </span>
                  </div>

                  {mainPlan ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">
                          Próx. service: <strong className="text-slate-200">{mainPlan.nextDueHours} hs</strong>
                        </span>
                        <span
                          className={`font-bold flex items-center gap-1 ${
                            serviceStatus === 'VENCIDO'
                              ? 'text-red-400'
                              : serviceStatus === 'PROXIMO'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {serviceStatus === 'VENCIDO' && (
                            <>
                              <AlertTriangle className="w-3 h-3" />
                              Vencido ({Math.abs(remainingHours).toFixed(1)} hs)
                            </>
                          )}
                          {serviceStatus === 'PROXIMO' && (
                            <>
                              <Clock className="w-3 h-3" />
                              Resta {remainingHours.toFixed(1)} hs
                            </>
                          )}
                          {serviceStatus === 'OPTIMO' && (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              Resta {remainingHours.toFixed(1)} hs
                            </>
                          )}
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            serviceStatus === 'VENCIDO'
                              ? 'bg-red-500'
                              : serviceStatus === 'PROXIMO'
                              ? 'bg-amber-400'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${serviceStatus === 'VENCIDO' ? 100 : progressPercent}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 italic">Sin plan de service activo</div>
                  )}
                </div>

                {/* Fila 3: Botones táctiles 50/50 */}
                <div className={`grid gap-2 ${canCreateOt ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedMachineForQr(machine)}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-700 active:scale-95"
                  >
                    <QrCode className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sticker QR</span>
                  </button>

                  {canCreateOt && (
                    <button
                      type="button"
                      onClick={() => onOpenQuickOt(machine.id)}
                      className="py-2 px-3 bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-indigo-500/40 active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Generar OT</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* TABLA DESKTOP (SOLO PANTALLAS >= MD) */}
      {/* ---------------------------------------------------- */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Código / Serie</th>
              <th className="py-3 px-4">Modelo & Capacidad</th>
              <th className="py-3 px-4">Planta / Sede</th>
              <th className="py-3 px-4">Horómetro Actual</th>
              <th className="py-3 px-4">Estado Service Preventivo</th>
              <th className="py-3 px-4">Disponibilidad</th>
              <th className="py-3 px-4">{canCreateOt ? 'Acción Rápida' : 'Permiso'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {machines.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center">
                  <div className="max-w-md mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-800 text-amber-400 mx-auto flex items-center justify-center">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-slate-200">
                      Ningún autoelevador registrado en la flota
                    </div>
                    <p className="text-xs text-slate-400">
                      Todavía no tenés unidades cargadas. Registrá tu primer equipo para comenzar a monitorear horómetros y turnos.
                    </p>
                    {onAddNewMachine && canCreateOt && (
                      <button
                        type="button"
                        onClick={onAddNewMachine}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-amber-600/30 active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Dar de Alta Primer Autoelevador</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : filteredMachines.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No se encontraron autoelevadores con los criterios seleccionados.
                </td>
              </tr>
            ) : (
              filteredMachines.map(machine => {
                // Cálculo de estado del service del plan activo principal
                const mainPlan = machine.maintenancePlans?.[0];
                let serviceStatus: 'OPTIMO' | 'PROXIMO' | 'VENCIDO' = 'OPTIMO';
                let remainingHours = 0;
                let progressPercent = 0;

                if (mainPlan) {
                  remainingHours = mainPlan.nextDueHours - machine.currentHours;
                  const completedInCycle = machine.currentHours - mainPlan.lastServiceHours;
                  progressPercent = Math.min(100, Math.max(0, (completedInCycle / mainPlan.intervalHours) * 100));

                  if (remainingHours <= 0) {
                    serviceStatus = 'VENCIDO';
                  } else if (remainingHours <= (mainPlan.toleranceHours ?? 30)) {
                    serviceStatus = 'PROXIMO';
                  }
                }

                return (
                  <tr
                    key={machine.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Código y Chasis */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200/50 dark:border-indigo-800/50">
                          {machine.internalCode}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                        Chasis: {machine.serialNumber}
                      </span>
                    </td>

                    {/* Modelo y Tipo */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {machine.brand} {machine.model}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {renderFuelIcon(machine.type)}
                        <span className="text-[10px] text-slate-500 font-medium">
                          {machine.capacityKg} kg • {machine.mastType}
                        </span>
                      </div>
                    </td>

                    {/* Cliente */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                        {machine.client?.name || 'En Base Central'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                        {machine.client?.address}
                      </div>
                    </td>

                    {/* Horómetro Actual */}
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {machine.currentHours.toFixed(1)} hs
                    </td>

                    {/* Semáforo de Service Preventivo */}
                    <td className="py-3.5 px-4 min-w-[200px]">
                      {mainPlan ? (
                        <div>
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              Próx: {mainPlan.nextDueHours} hs
                            </span>
                            <span
                              className={`font-bold flex items-center gap-1 ${
                                serviceStatus === 'VENCIDO'
                                  ? 'text-red-600 dark:text-red-400'
                                  : serviceStatus === 'PROXIMO'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {serviceStatus === 'VENCIDO' && (
                                <>
                                  <AlertTriangle className="w-3 h-3 animate-pulse" />
                                  Vencido ({Math.abs(remainingHours).toFixed(1)} hs)
                                </>
                              )}
                              {serviceStatus === 'PROXIMO' && (
                                <>
                                  <Clock className="w-3 h-3" />
                                  Resta {remainingHours.toFixed(1)} hs
                                </>
                              )}
                              {serviceStatus === 'OPTIMO' && (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  Resta {remainingHours.toFixed(1)} hs
                                </>
                              )}
                            </span>
                          </div>

                          {/* Barra de progreso */}
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all duration-500 ${
                                serviceStatus === 'VENCIDO'
                                  ? 'bg-red-500'
                                  : serviceStatus === 'PROXIMO'
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${serviceStatus === 'VENCIDO' ? 100 : progressPercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Sin plan activo</span>
                      )}
                    </td>

                    {/* Estado de Disponibilidad */}
                    <td className="py-3.5 px-4">
                      {machine.status === 'OPERATIVO' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Operativo
                        </span>
                      )}
                      {machine.status === 'EN_REPARACION' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 font-bold text-[11px] animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                          Parado / Falla
                        </span>
                      )}
                      {machine.status === 'INACTIVO' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          Inactivo
                        </span>
                      )}
                    </td>

                    {/* Botones de Acción */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMachineForQr(machine)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg text-xs transition-colors border border-slate-300 dark:border-slate-700 active:scale-95"
                          title="Ver e imprimir sticker QR"
                        >
                          <QrCode className="w-3.5 h-3.5 text-amber-500" />
                          <span className="hidden sm:inline">QR</span>
                        </button>

                        {canCreateOt ? (
                          <button
                            type="button"
                            onClick={() => onOpenQuickOt(machine.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 font-semibold rounded-lg text-xs transition-colors border border-indigo-200/60 dark:border-indigo-800/60 active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Generar OT</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium italic">
                            Solo lectura
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Impresor de Sticker QR */}
      <ForkliftQrPrintModal
        isOpen={!!selectedMachineForQr}
        onClose={() => setSelectedMachineForQr(null)}
        machine={selectedMachineForQr}
        company={currentCompany}
      />
    </div>
  );
};
