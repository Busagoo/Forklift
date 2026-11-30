'use client';

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { TechnicianWorkOrderView } from '../components/technician/TechnicianWorkOrderView';
import { SrtComplianceApp } from '../components/mobile/SrtComplianceApp';
import { CompanyShiftChecklistView } from '../components/checklist/CompanyShiftChecklistView';
import { AdminManagementHub } from '../components/admin/AdminManagementHub';
import { MobileTeamAccessManager } from '../components/admin/MobileTeamAccessManager';
import { MobileLoginGateScreen } from '../components/auth/MobileLoginGateScreen';
import { PaywallGateScreen } from '../components/billing/PaywallGateScreen';
import { UserSettingsModal } from '../components/profile/UserSettingsModal';
import { LoginModal } from '../components/auth/LoginModal';
import { PwaInstallPrompt } from '../components/pwa/PwaInstallPrompt';
import { TutorialGuideModal } from '../components/common/TutorialGuideModal';
import { ExcelExportService } from '../services/excelExportService';
import { DataService } from '../services/dataService';
import { PreventiveMaintenanceEngine } from '../services/preventiveMaintenanceEngine';
import { 
  WorkOrder, 
  ChecklistItemRecord, 
  WorkOrderPartItem, 
  Machine, 
  Client, 
  User, 
  Part, 
  UserRole,
  Company 
} from '../types/gmao';
import { LockoutTagoutState } from '../types/srt960';
import { CompanyShiftChecklistSubmission } from '../types/companyChecklist';
import { 
  Truck, 
  Wrench, 
  HardHat, 
  Monitor, 
  Settings, 
  LogIn, 
  LogOut, 
  FileSpreadsheet, 
  ShieldCheck, 
  Download, 
  CheckCircle2, 
  Menu, 
  X,
  User as UserIcon, 
  Bell, 
  ClipboardCheck, 
  Building2, 
  Users,
  Building,
  ChevronDown,
  Check,
  Crown,
  Layers,
  Eye,
  Lock,
  BookOpen
} from 'lucide-react';

function MainAppContent() {
  const { 
    appMode,
    setAppMode,
    currentUser, 
    isAuthenticated, 
    hasActiveSubscription,
    logout, 
    switchUserRoleDemo,
    currentCompany,
    companiesList,
    switchCompany,
    refreshUsers,
    extendSubscription,
    cancelAutoDebit
  } = useAuth();

  const [isExtendingSub, setIsExtendingSub] = useState(false);
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
  const [isCancellingSub, setIsCancellingSub] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && isAuthenticated && hasActiveSubscription && currentUser?.id) {
      const seenKey = `forklift_tutorial_seen_${currentUser.id}`;
      if (!localStorage.getItem(seenKey)) {
        setIsTutorialOpen(true);
      }
    }
  }, [isAuthenticated, hasActiveSubscription, currentUser?.id]);

  const handleCloseTutorial = () => {
    if (typeof window !== 'undefined' && currentUser?.id) {
      localStorage.setItem(`forklift_tutorial_seen_${currentUser.id}`, 'true');
    }
    setIsTutorialOpen(false);
  };

  const daysUntilExpiry = currentCompany?.subscriptionExpiresAt
    ? Math.ceil((new Date(currentCompany.subscriptionExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const handleEarlyExtend = async (mode: 'ONE_TIME' | 'AUTO_RECURRING') => {
    try {
      setIsExtendingSub(true);
      const url = await extendSubscription(mode);
      if (url) window.location.href = url;
    } catch (e: any) {
      alert(e?.message || 'No se pudo iniciar la renovación.');
    } finally {
      setIsExtendingSub(false);
    }
  };

  const handleCancelAutoDebit = async () => {
    try {
      setIsCancellingSub(true);
      await cancelAutoDebit();
      alert('Débito automático cancelado correctamente en Mercado Pago. Seguís teniendo acceso hasta la fecha de vencimiento actual.');
      setIsBillingModalOpen(false);
    } catch (e: any) {
      alert(e?.message || 'No se pudo cancelar el débito automático.');
    } finally {
      setIsCancellingSub(false);
    }
  };

  const isSuperAdmin = currentUser?.role === 'SUPERADMIN';
  const isAdmin = currentUser?.role === 'ADMIN' || isSuperAdmin;
  const isCoordinator = currentUser?.role === 'COORDINADOR';
  const isTechnician = currentUser?.role === 'TECNICO';
  const isOperator = currentUser?.role === 'OPERADOR';
  const isPreviewMode = false;

  // Vistas disponibles del sistema
  const [activeModule, setActiveModule] = useState<'DASHBOARD' | 'COMPANY_CHECKLIST' | 'ADMIN_HUB' | 'TEAM_ACCESS' | 'SRT_960' | 'WORK_ORDERS'>('DASHBOARD');
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Si el usuario es un Operador o Técnico, restringir vistas automáticamente (RBAC)
  useEffect(() => {
    if (isOperator && (activeModule === 'ADMIN_HUB' || activeModule === 'TEAM_ACCESS' || activeModule === 'WORK_ORDERS')) {
      setActiveModule('COMPANY_CHECKLIST');
    } else if (isTechnician && (activeModule === 'ADMIN_HUB' || activeModule === 'TEAM_ACCESS')) {
      setActiveModule('WORK_ORDERS');
    } else if (!isAdmin && activeModule === 'TEAM_ACCESS') {
      setActiveModule('DASHBOARD');
    }
  }, [currentUser?.role, activeModule, isOperator, isTechnician, isAdmin]);

  // Estado centralizado conectado con DataService (Base de datos multi-tenant)
  const [machines, setMachines] = useState<Machine[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [activeWorkOrders, setActiveWorkOrders] = useState<WorkOrder[]>([]);
  const [companySubmissions, setCompanySubmissions] = useState<CompanyShiftChecklistSubmission[]>([]);
  const [selectedWorkOrderForTech, setSelectedWorkOrderForTech] = useState<WorkOrder | null>(null);

  // Modales
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Recarga y sincronización de datos aislados por la Empresa Activa
  const reloadData = () => {
    const activeCompId = currentCompany?.id || DataService.getActiveCompanyId();
    const loadedMachines = DataService.getMachines(activeCompId);
    const loadedClients = DataService.getClients(activeCompId);
    const loadedUsers = DataService.getUsers(activeCompId);
    const loadedParts = DataService.getParts(activeCompId);
    const loadedWorkOrders = DataService.getWorkOrders(activeCompId);
    const loadedChecklists = DataService.getChecklists(activeCompId);

    setMachines(loadedMachines);
    setClients(loadedClients);
    setUsers(loadedUsers);
    setParts(loadedParts);
    setActiveWorkOrders(loadedWorkOrders);
    setCompanySubmissions(loadedChecklists);

    if (loadedWorkOrders.length > 0) {
      setSelectedWorkOrderForTech(loadedWorkOrders[0]);
    } else {
      setSelectedWorkOrderForTech(null);
    }
  };

  useEffect(() => {
    reloadData();
  }, [currentCompany?.id]);

  // Manejo de eventos LOTO desde la app del operador
  const handleLotoTriggered = (loto: LockoutTagoutState) => {
    const targetMachine = machines.find(m => m.internalCode === loto.machineCode);
    const newUrgentOt: Partial<WorkOrder> = {
      companyId: currentCompany?.id,
      machineId: targetMachine?.id || (machines[0]?.id ?? 'sin-equipo'),
      type: 'AUXILIO',
      priority: 'URGENTE_MAQUINA_PARADA',
      status: 'PENDIENTE',
      reportedIssue: `🚨 EQUIPO BLOQUEADO POR RES. SRT 960/15 (TAG #${loto.tagNumber}). ${loto.reason}. Operador: ${loto.operatorName}. Llave inmovilizada.`,
      hoursAtService: targetMachine?.currentHours || 0
    };

    DataService.saveWorkOrder(newUrgentOt);
    if (targetMachine) {
      DataService.saveMachine({
        ...targetMachine,
        status: 'EN_REPARACION'
      });
    }
    reloadData();
  };

  // Manejo de finalización de Checklist de la Empresa (23 Puntos - Check.xls)
  const handleCompanyChecklistComplete = (submission: CompanyShiftChecklistSubmission, createdOt?: WorkOrder) => {
    const submissionWithCompany = {
      ...submission,
      companyId: submission.companyId || currentCompany?.id
    };
    DataService.saveChecklist(submissionWithCompany);

    // Actualizar horómetro acumulado del autoelevador
    if (submission.machineId && submission.finalHours) {
      DataService.updateMachineHorometer(submission.machineId, submission.finalHours);
    }

    if (createdOt) {
      DataService.saveWorkOrder({
        ...createdOt,
        companyId: createdOt.companyId || currentCompany?.id
      });
      const targetMachine = machines.find(m => m.id === createdOt.machineId);
      if (targetMachine && (createdOt.priority === 'URGENTE_MAQUINA_PARADA' || createdOt.type === 'AUXILIO')) {
        DataService.saveMachine({
          ...targetMachine,
          status: 'EN_REPARACION'
        });
      }
    }

    // Motor de preventivos: evaluar planes de mantenimiento según nuevo horómetro
    const targetMachine = machines.find(m => m.id === submission.machineId || m.internalCode === submission.machineCode);
    if (targetMachine && targetMachine.maintenancePlans && targetMachine.maintenancePlans.length > 0) {
      const engine = new PreventiveMaintenanceEngine();
      targetMachine.maintenancePlans.forEach(plan => {
        const evalResult = engine.evaluatePlan(targetMachine, plan, submission.finalHours);
        if (evalResult.status === 'VENCIDO' || evalResult.status === 'PROXIMO') {
          const hasExistingOt = activeWorkOrders.some(
            wo => wo.machineId === targetMachine.id && wo.type === 'PREVENTIVO' && wo.status !== 'FINALIZADA' && wo.status !== 'CANCELADA'
          );

          if (!hasExistingOt) {
            const preventiveOt: Partial<WorkOrder> = {
              companyId: currentCompany?.id,
              machineId: targetMachine.id,
              type: 'PREVENTIVO',
              priority: evalResult.status === 'VENCIDO' ? 'ALTA' : 'MEDIA',
              status: 'PENDIENTE',
              reportedIssue: `📅 Service Preventivo Automatizado: ${plan.name}. Horómetro actual: ${submission.finalHours.toFixed(1)} hs (Próximo vencimiento: ${plan.nextDueHours} hs).`,
              hoursAtService: submission.finalHours
            };
            DataService.saveWorkOrder(preventiveOt);
          }
        }
      });
    }

    reloadData();
  };

  // Manejo de finalización de inspección SRT 960/15
  const handleSrtShiftSubmitted = (record: {
    machineId: string;
    machineCode: string;
    operatorName: string;
    initialHorometer: number;
    finalHorometer: number;
    shiftSignature: string;
    shiftNotes?: string;
    preOpChecks: any[];
  }) => {
    if (record.machineId && record.finalHorometer) {
      DataService.updateMachineHorometer(record.machineId, record.finalHorometer);
    }

    const machine = machines.find(m => m.id === record.machineId || m.internalCode === record.machineCode);
    const hasFaults = (record.preOpChecks || []).some((c: any) => c.status === 'NO_CONFORME');

    const submission: CompanyShiftChecklistSubmission = {
      id: `srt-${Date.now()}`,
      companyId: currentCompany?.id,
      clientName: machine?.client?.name || currentCompany?.name || 'Cliente en Planta',
      machineId: record.machineId,
      machineCode: record.machineCode,
      date: new Date().toISOString().split('T')[0],
      shift: '06 A 14',
      operatorName: record.operatorName || currentUser?.name || 'Operador',
      operatorDni: currentUser?.phone || '00.000.000',
      initialHours: record.initialHorometer,
      finalHours: record.finalHorometer,
      hoursWorked: Math.max(0, Number((record.finalHorometer - record.initialHorometer).toFixed(1))),
      items: (record.preOpChecks || []).map((c: any, idx: number) => ({
        itemId: idx + 1,
        code: `SRT-${idx + 1}`,
        title: `${c.item} - ${c.condition}`,
        selectedValue: c.status === 'CONFORME' ? 'BIEN' : c.status === 'NO_CONFORME' ? 'MAL' : 'REGULAR',
        isConforme: c.status === 'CONFORME',
        isCriticalFault: c.status === 'NO_CONFORME',
        observation: c.status === 'NO_CONFORME' ? 'Falla detectada en inspección pre-operacional' : ''
      })),
      hasCriticalFaults: hasFaults,
      criticalFaultsSummary: (record.preOpChecks || [])
        .filter((c: any) => c.status === 'NO_CONFORME')
        .map((c: any) => `${c.item}: ${c.condition}`),
      observations: `Protocolo Res. SRT 960/15. ${record.shiftNotes || ''}`,
      signatureDataUrl: record.shiftSignature,
      clarificationName: record.operatorName || currentUser?.name || 'Operador',
      submittedAt: new Date()
    };
    DataService.saveChecklist(submission);
    reloadData();
  };

  const handleFinalizeWorkOrder = async (finalizedData: {
    workOrderId: string;
    machineId: string;
    hoursAtService: number;
    checklistItems: ChecklistItemRecord[];
    partsUsed: WorkOrderPartItem[];
    signatureUrl: string;
    signedByName: string;
    signedByDni: string;
    rootCause?: string;
  }) => {
    const existing = activeWorkOrders.find(w => w.id === finalizedData.workOrderId);
    const woToSave: Partial<WorkOrder> = existing
      ? {
          ...existing,
          companyId: existing.companyId || currentCompany?.id,
          status: 'FINALIZADA',
          hoursAtService: finalizedData.hoursAtService,
          checklistItems: finalizedData.checklistItems,
          partsUsed: finalizedData.partsUsed,
          signatureUrl: finalizedData.signatureUrl,
          signedByName: finalizedData.signedByName,
          signedByDni: finalizedData.signedByDni,
          rootCause: finalizedData.rootCause,
          completedAt: new Date()
        }
      : {
          id: finalizedData.workOrderId,
          companyId: currentCompany?.id,
          otNumber: Math.max(...activeWorkOrders.map(w => w.otNumber), 1000) + 1,
          machineId: finalizedData.machineId,
          type: 'CORRECTIVO',
          priority: 'ALTA',
          status: 'FINALIZADA',
          hoursAtService: finalizedData.hoursAtService,
          checklistItems: finalizedData.checklistItems,
          partsUsed: finalizedData.partsUsed,
          signatureUrl: finalizedData.signatureUrl,
          signedByName: finalizedData.signedByName,
          signedByDni: finalizedData.signedByDni,
          rootCause: finalizedData.rootCause,
          completedAt: new Date(),
          createdAt: new Date()
        };

    DataService.saveWorkOrder(woToSave);

    const targetMachine = machines.find(m => m.id === finalizedData.machineId || m.id === existing?.machineId);
    if (targetMachine) {
      DataService.saveMachine({
        ...targetMachine,
        status: 'OPERATIVO',
        currentHours: finalizedData.hoursAtService
      });
    }

    reloadData();
    alert(`🎉 ¡Reparación finalizada con éxito! El autoelevador ${targetMachine?.internalCode || ''} ha sido reparado y restablecido a OPERATIVO en el Dashboard de Flota.`);
    setActiveModule('DASHBOARD');
  };

  const handleStartRepairForMachine = (machineId: string, reportedIssue: string) => {
    const targetMachine = machines.find(m => m.id === machineId);
    const newOt: Partial<WorkOrder> = {
      companyId: currentCompany?.id,
      machineId,
      technicianId: currentUser?.id,
      type: 'CORRECTIVO',
      priority: 'ALTA',
      status: 'EN_CURSO',
      reportedIssue: reportedIssue || 'Intervención y reparación técnica directa en taller',
      hoursAtService: targetMachine?.currentHours || 0
    };
    const saved = DataService.saveWorkOrder(newOt);
    if (targetMachine) {
      DataService.saveMachine({
        ...targetMachine,
        status: 'EN_REPARACION'
      });
    }
    reloadData();
    setSelectedWorkOrderForTech(saved);
  };

  const handleSwitchToTechView = (workOrder: WorkOrder) => {
    setSelectedWorkOrderForTech(workOrder);
    setActiveModule('WORK_ORDERS');
  };

  const handleExportExcel = () => {
    ExcelExportService.exportFullGmaoReport(machines, activeWorkOrders, parts, companySubmissions);
  };

  // Conteo de OTs pendientes para mostrar badge
  const pendingOtsCount = activeWorkOrders.filter(wo => wo.status === 'PENDIENTE' || wo.status === 'ASIGNADA').length;

  // --------------------------------------------------------------------------
  // GATES DE PRODUCCIÓN: AUTH OBLIGATORIO + PAYWALL DE SUSCRIPCIÓN
  // --------------------------------------------------------------------------
  if (!isPreviewMode && !isAuthenticated) {
    return <MobileLoginGateScreen />;
  }

  if (!isPreviewMode && isAuthenticated && !hasActiveSubscription) {
    return <PaywallGateScreen />;
  }

  const canSwitchTenants = isPreviewMode || isSuperAdmin;

  const navigateModule = (mod: typeof activeModule) => {
    setActiveModule(mod);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white overflow-x-hidden">

      {/* BANNER DE RENOVACIÓN ANTICIPADA (CUANDO FALTAN <= 3 DÍAS PARA VENCER) */}
      {!isPreviewMode && isAdmin && daysUntilExpiry !== null && daysUntilExpiry <= 3 && (
        <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-emerald-500/20 border-b border-amber-500/40 px-3 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-200 font-bold">
              <Crown className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>
                {daysUntilExpiry > 0
                  ? `Tu suscripción vence en ${daysUntilExpiry} día${daysUntilExpiry === 1 ? '' : 's'}. Podés extenderla ahora antes del corte.`
                  : 'Tu período mensual está vencido. Extendé tu plan para mantener el acceso.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isExtendingSub}
                onClick={() => handleEarlyExtend('ONE_TIME')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition-all disabled:opacity-50"
              >
                {isExtendingSub ? 'Abriendo...' : 'Extender 30 días'}
              </button>
              <button
                type="button"
                disabled={isExtendingSub}
                onClick={() => handleEarlyExtend('AUTO_RECURRING')}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] transition-all disabled:opacity-50"
              >
                Pasar a Débito Automático
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* HEADER MINIMALISTA CON NOMBRE DE EMPRESA */}
      {/* ---------------------------------------------------- */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-slate-800 px-3 sm:px-5 py-2.5 shadow-md">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          
          {/* Identidad de la Empresa Activa */}
          <div className="flex items-center gap-2.5 min-w-0 shrink">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-amber-500/50 p-0 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0 overflow-hidden">
              <img src="/logo.png" alt="ForkLift" className="w-full h-full object-cover" />
            </div>

            <div className="relative min-w-0 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  if (canSwitchTenants) setIsCompanyDropdownOpen(!isCompanyDropdownOpen);
                }}
                className={`flex items-center gap-1 text-left transition-all min-w-0 max-w-full ${
                  canSwitchTenants ? 'hover:opacity-85 cursor-pointer' : 'cursor-default'
                }`}
                title={currentCompany.name}
              >
                <span className="text-sm font-black text-white truncate max-w-[130px] xl:max-w-[190px] block">
                  {currentCompany.name}
                </span>
                {canSwitchTenants && (
                  <ChevronDown className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
                )}
              </button>

              {/* Menú de Empresas Disponibles (solo Preview o SuperAdmin) */}
              {canSwitchTenants && isCompanyDropdownOpen && (
                <div className="absolute left-0 mt-2 w-72 sm:w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center justify-between border-b border-slate-800 mb-1">
                    <span>Cambiar Empresa</span>
                    <span className="text-purple-400">{companiesList.length} activas</span>
                  </div>
                  <div className="space-y-1">
                    {companiesList.map(comp => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          switchCompany(comp.id);
                          setIsCompanyDropdownOpen(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between ${
                          comp.id === currentCompany.id
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="pr-2 min-w-0">
                          <div className="leading-tight truncate">{comp.name}</div>
                          <div className={`text-[10px] font-mono mt-0.5 ${comp.id === currentCompany.id ? 'text-purple-200' : 'text-slate-500'}`}>
                            CUIT: {comp.cuit}
                          </div>
                        </div>
                        {comp.id === currentCompany.id && (
                          <Check className="w-4 h-4 text-white flex-shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                  {isSuperAdmin && (
                    <div className="mt-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          navigateModule('ADMIN_HUB');
                          setIsCompanyDropdownOpen(false);
                        }}
                        className="w-full text-center py-1.5 text-[11px] font-bold text-purple-400 hover:text-purple-300 transition-colors"
                      >
                        Administrar Empresas
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Menú de Navegación de Escritorio (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs font-bold shrink-0 whitespace-nowrap">
            <button
              onClick={() => navigateModule('DASHBOARD')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                activeModule === 'DASHBOARD'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Monitor className="w-4 h-4 shrink-0" />
              <span>Flota</span>
            </button>

            <button
              onClick={() => navigateModule('COMPANY_CHECKLIST')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                activeModule === 'COMPANY_CHECKLIST'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ClipboardCheck className={`w-4 h-4 shrink-0 ${activeModule === 'COMPANY_CHECKLIST' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Planilla Turno</span>
            </button>

            <button
              onClick={() => navigateModule('SRT_960')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                activeModule === 'SRT_960'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <HardHat className="w-4 h-4 shrink-0" />
              <span>Pre-Operacional</span>
            </button>

            {!isOperator && (
              <button
                onClick={() => navigateModule('WORK_ORDERS')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all relative whitespace-nowrap ${
                  activeModule === 'WORK_ORDERS'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wrench className="w-4 h-4 shrink-0" />
                <span>Taller</span>
                {pendingOtsCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {pendingOtsCount}
                  </span>
                )}
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => navigateModule('TEAM_ACCESS')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                  activeModule === 'TEAM_ACCESS'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Equipo</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => navigateModule('ADMIN_HUB')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                  activeModule === 'ADMIN_HUB'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-purple-400" />
                <span>Administración</span>
              </button>
            )}
          </nav>

          {/* Acciones de Usuario y Menú Desplegable Móvil */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {isPreviewMode && (
              <div className="hidden xl:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
                <span className="text-slate-500 px-1.5">Rol:</span>
                {(['SUPERADMIN', 'ADMIN', 'COORDINADOR', 'TECNICO', 'OPERADOR'] as const).map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => switchUserRoleDemo(r)}
                    className={`px-2 py-1 rounded-lg transition-all ${
                      currentUser?.role === r
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title={`Cambiar vista al rol ${r}`}
                  >
                    {r === 'SUPERADMIN' && 'Super'}
                    {r === 'ADMIN' && 'Admin'}
                    {r === 'COORDINADOR' && 'Coord'}
                    {r === 'TECNICO' && 'Técnico'}
                    {r === 'OPERADOR' && 'Operador'}
                  </button>
                ))}
              </div>
            )}

            {/* Botón Exportar a Excel (visible directo en tablet/desktop; en mobile dentro del menú) */}
            <button
              onClick={handleExportExcel}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
              title="Descargar reporte en formato Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Excel</span>
            </button>

            {isAuthenticated && currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsTutorialOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-black transition-all"
                  title="Ver guía rápida y tutorial de uso"
                >
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Tutorial</span>
                </button>
                {isAdmin && !isPreviewMode && (
                  <button
                    type="button"
                    onClick={() => setIsBillingModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-black transition-all"
                    title="Gestionar suscripción y débito automático"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Suscripción</span>
                  </button>
                )}
                <button
                  onClick={() => setIsSettingsOpen(true)}
                  className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 transition-all text-left"
                  title="Mi cuenta"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-600/25 border border-indigo-400/50 flex items-center justify-center text-indigo-300 flex-shrink-0">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="hidden lg:block text-left pr-1">
                    <span className="text-xs font-bold block text-white leading-tight">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] text-indigo-400 font-bold block">
                      {currentUser.jobTitle || currentUser.role}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="lg:hidden p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors"
                  aria-label="Abrir menú"
                >
                  {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>

                <button
                  onClick={logout}
                  className="hidden lg:inline-flex p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-xl transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsLoginOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 transition-all active:scale-95"
              >
                <LogIn className="w-4 h-4" />
                <span>Ingresar</span>
              </button>
            )}
          </div>
        </div>

        {/* Menú desplegable compacto en Mobile (sin barra fija inferior) */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-slate-800 space-y-2 animate-in fade-in slide-in-from-top-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => navigateModule('DASHBOARD')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                  activeModule === 'DASHBOARD'
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>Flota</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('COMPANY_CHECKLIST')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                  activeModule === 'COMPANY_CHECKLIST'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Planilla Turno</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('SRT_960')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                  activeModule === 'SRT_960'
                    ? 'bg-amber-600 text-white border-amber-500'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                <HardHat className="w-4 h-4" />
                <span>Pre-Operacional</span>
              </button>

              {!isOperator && (
                <button
                  type="button"
                  onClick={() => navigateModule('WORK_ORDERS')}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border ${
                    activeModule === 'WORK_ORDERS'
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    <span>Taller</span>
                  </span>
                  {pendingOtsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px]">
                      {pendingOtsCount}
                    </span>
                  )}
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigateModule('TEAM_ACCESS')}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                    activeModule === 'TEAM_ACCESS'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Mi Equipo</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigateModule('ADMIN_HUB')}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border ${
                    activeModule === 'ADMIN_HUB'
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Administración</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  handleExportExcel();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-950/60 text-emerald-300 border border-emerald-800/60"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Exportar Excel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-950/50 text-red-300 border border-red-900/60"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ---------------------------------------------------- */}
      {/* CUERPO PRINCIPAL DEL MÓDULO ACTIVO */}
      {/* ---------------------------------------------------- */}
      <main className="flex-1 pb-24 lg:pb-8 overflow-x-hidden">
        {/* VISTA 0: MI EQUIPO & PUESTOS */}
        {activeModule === 'TEAM_ACCESS' && isAdmin && (
          <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
            <MobileTeamAccessManager
              company={currentCompany}
              users={users}
              machinesCount={machines.length}
              onUsersChanged={() => {
                refreshUsers();
                reloadData();
              }}
            />
          </div>
        )}

        {/* VISTA 1: DASHBOARD GENERAL DE FLOTA */}
        {activeModule === 'DASHBOARD' && (
          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
            <AdminDashboard
              initialMachines={machines}
              initialWorkOrders={activeWorkOrders}
              technicians={users.filter(u => u.role === 'TECNICO')}
              partsCatalog={parts}
              companySubmissions={companySubmissions}
              currentUser={currentUser}
              onSwitchToTechView={handleSwitchToTechView}
              onNavigateToAdmin={isAdmin ? () => navigateModule('ADMIN_HUB') : undefined}
              onNavigateToChecklist={() => navigateModule('COMPANY_CHECKLIST')}
              onNavigateToTeam={isAdmin ? () => navigateModule('TEAM_ACCESS') : undefined}
              onDataChanged={reloadData}
            />
          </div>
        )}

        {/* VISTA 2: PLANILLA DE TURNO (23 PUNTOS) */}
        {activeModule === 'COMPANY_CHECKLIST' && (
          <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
            <CompanyShiftChecklistView
              machines={machines}
              operators={users}
              currentOperator={currentUser}
              previousSubmissions={companySubmissions}
              onSubmissionComplete={handleCompanyChecklistComplete}
              onNavigateToAdmin={isAdmin ? () => navigateModule('ADMIN_HUB') : undefined}
              onSwitchToSrt={() => navigateModule('SRT_960')}
            />
          </div>
        )}

        {/* VISTA 3: ADMINISTRACIÓN DE EMPRESA */}
        {activeModule === 'ADMIN_HUB' && (
          isAdmin ? (
            <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
              <AdminManagementHub
                companies={companiesList}
                activeCompanyId={currentCompany.id}
                clients={clients}
                machines={machines}
                users={users}
                parts={parts}
                onDataChanged={reloadData}
                onSwitchCompany={(id) => {
                  switchCompany(id);
                  reloadData();
                }}
              />
            </div>
          ) : (
            <div className="w-full max-w-lg mx-auto px-4 py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-red-950/60 text-red-400 mx-auto flex items-center justify-center border border-red-800">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-white">Acceso Restringido</h2>
              <p className="text-sm text-slate-400">
                El módulo de Administración de Empresas, Flota y Usuarios está reservado para Administradores.
              </p>
              <button
                type="button"
                onClick={() => setActiveModule(isOperator ? 'COMPANY_CHECKLIST' : 'DASHBOARD')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md"
              >
                Volver
              </button>
            </div>
          )
        )}

        {/* VISTA 4: PROTOCOLO RES. SRT 960/15 & LOTO */}
        {activeModule === 'SRT_960' && (
          <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-6 space-y-4">
            {/* Selector de Modalidad Unificado */}
            <div className="flex items-center gap-2 p-1 bg-slate-900 rounded-2xl border border-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setActiveModule('COMPANY_CHECKLIST')}
                className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Planilla Diaria (23 Pts)</span>
              </button>
              <span className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-black text-xs shadow-sm flex items-center gap-1.5 cursor-default">
                <HardHat className="w-3.5 h-3.5" />
                <span>Protocolo Res. SRT 960/15</span>
              </span>
            </div>

            <SrtComplianceApp
              machines={machines}
              operators={users}
              currentOperator={currentUser}
              onLotoTriggered={handleLotoTriggered}
              onShiftSubmitted={handleSrtShiftSubmitted}
              onNavigateToAdmin={isAdmin ? () => setActiveModule('ADMIN_HUB') : undefined}
            />
          </div>
        )}

        {/* VISTA 5: TALLER Y EJECUCIÓN DE ÓRDENES DE TRABAJO */}
        {activeModule === 'WORK_ORDERS' && (
          !isOperator ? (
            <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-6">
              <TechnicianWorkOrderView
                machines={machines}
                workOrders={activeWorkOrders}
                initialWorkOrder={selectedWorkOrderForTech}
                availablePartsCatalog={parts}
                onFinalizeWorkOrder={handleFinalizeWorkOrder}
                onStartRepairForMachine={handleStartRepairForMachine}
                onSelectWorkOrder={(wo) => setSelectedWorkOrderForTech(wo)}
                onReturnToDashboard={() => setActiveModule('DASHBOARD')}
              />
            </div>
          ) : (
            <div className="w-full max-w-lg mx-auto px-4 py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-950/60 text-amber-400 mx-auto flex items-center justify-center border border-amber-800">
                <Wrench className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-white">Módulo Técnico</h2>
              <p className="text-sm text-slate-400">
                El despacho y cierre de órdenes de servicio técnico está reservado a técnicos y personal de taller.
              </p>
              <button
                type="button"
                onClick={() => setActiveModule('COMPANY_CHECKLIST')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md"
              >
                Ir a Checklist
              </button>
            </div>
          )
        )}
      </main>

      {/* ---------------------------------------------------- */}
      {/* BARRA INFERIOR TÁCTIL MÓVIL (MOBILE BOTTOM NAV) */}
      {/* ---------------------------------------------------- */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 lg:hidden px-2 py-1.5 shadow-2xl">
        <div className="flex items-center justify-around gap-1">
          <button
            type="button"
            onClick={() => navigateModule('DASHBOARD')}
            className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all ${
              activeModule === 'DASHBOARD'
                ? 'text-indigo-400 bg-indigo-950/60 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] font-semibold">Flota</span>
          </button>

          <button
            type="button"
            onClick={() => navigateModule('COMPANY_CHECKLIST')}
            className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all ${
              activeModule === 'COMPANY_CHECKLIST'
                ? 'text-amber-400 bg-amber-950/60 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ClipboardCheck className="w-5 h-5 mb-0.5 text-amber-400" />
            <span className="text-[10px] font-semibold">Planilla</span>
          </button>

          <button
            type="button"
            onClick={() => navigateModule('SRT_960')}
            className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all ${
              activeModule === 'SRT_960'
                ? 'text-amber-400 bg-amber-950/60 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HardHat className="w-5 h-5 mb-0.5 text-amber-400" />
            <span className="text-[10px] font-semibold">Pre-Op</span>
          </button>

          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => navigateModule('TEAM_ACCESS')}
                className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all ${
                  activeModule === 'TEAM_ACCESS'
                    ? 'text-emerald-400 bg-emerald-950/60 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-5 h-5 mb-0.5 text-emerald-400" />
                <span className="text-[10px] font-semibold">Equipo</span>
              </button>
              <button
                type="button"
                onClick={() => navigateModule('ADMIN_HUB')}
                className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all ${
                  activeModule === 'ADMIN_HUB'
                    ? 'text-purple-400 bg-purple-950/60 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-5 h-5 mb-0.5 text-purple-400" />
                <span className="text-[10px] font-semibold">Admin</span>
              </button>
            </>
          ) : !isOperator ? (
            <button
              type="button"
              onClick={() => navigateModule('WORK_ORDERS')}
              className={`flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl transition-all relative ${
                activeModule === 'WORK_ORDERS'
                  ? 'text-blue-400 bg-blue-950/60 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-semibold">Taller</span>
              {pendingOtsCount > 0 && (
                <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {pendingOtsCount}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex-1 flex flex-col items-center py-1.5 px-1 rounded-xl text-slate-400 hover:text-slate-200"
            >
              <UserIcon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-semibold">Cuenta</span>
            </button>
          )}
        </div>
      </nav>

      {/* Prompt discreto para instalar acceso directo */}
      <PwaInstallPrompt />

      {/* Modal de Configuración y Cambio Único de Contraseña */}
      <UserSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Modal de Inicio de Sesión (Google & Credenciales) */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
      />

      {/* Modal de Tutorial / Guía Rápida (Primera vez + Botón Tutorial) */}
      <TutorialGuideModal
        isOpen={isTutorialOpen}
        onClose={handleCloseTutorial}
      />

      {/* Modal de Gestión de Suscripción y Cancelación en 1 Clic */}
      {isBillingModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-black text-white">Mi Suscripción</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBillingModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Plan actual:</span>
                <span className="font-black text-white">{currentCompany?.plan || 'PROFESSIONAL'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Estado:</span>
                <span className="font-black text-emerald-400">
                  {currentCompany?.subscriptionStatus === 'TRIALING' ? 'Prueba Gratuita (7 días)' : 'Activo'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Modalidad:</span>
                <span className="font-bold text-indigo-300">
                  {currentCompany?.billingMode === 'AUTO_RECURRING'
                    ? 'Débito Automático Mensual'
                    : 'Pago Único (30 días)'}
                </span>
              </div>
              {daysUntilExpiry !== null && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Vencimiento / Próximo ciclo:</span>
                  <span className="font-bold text-amber-300">
                    {daysUntilExpiry > 0 ? `En ${daysUntilExpiry} días` : 'Vencido'}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isExtendingSub}
                onClick={() => handleEarlyExtend('ONE_TIME')}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all disabled:opacity-50"
              >
                {isExtendingSub ? 'Abriendo Mercado Pago...' : 'Extender 30 días ahora'}
              </button>

              {currentCompany?.billingMode !== 'AUTO_RECURRING' ? (
                <button
                  type="button"
                  disabled={isExtendingSub}
                  onClick={() => handleEarlyExtend('AUTO_RECURRING')}
                  className="w-full py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition-all disabled:opacity-50"
                >
                  Activar Débito Automático Mensual
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isCancellingSub}
                  onClick={handleCancelAutoDebit}
                  className="w-full py-3 px-4 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-black text-xs transition-all disabled:opacity-50"
                >
                  {isCancellingSub ? 'Cancelando en Mercado Pago...' : 'Cancelar Débito Automático'}
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              Si cancelás el débito automático, no se realizarán cobros futuros y conservás el acceso hasta finalizar el período vigente.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppRoot() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
