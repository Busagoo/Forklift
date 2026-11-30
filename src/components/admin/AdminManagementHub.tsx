'use client';

import React, { useState, useEffect } from 'react';
import { 
  Client, 
  Machine, 
  User, 
  Part, 
  UserRole, 
  MachineFuelType, 
  MastType, 
  MachineStatus, 
  PartCategory, 
  Company, 
  CompanySubscriptionPlan 
} from '../../types/gmao';
import { DataService } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import { 
  Building2, 
  Truck, 
  Users, 
  Package, 
  Plus, 
  Pencil, 
  Trash2, 
  ShieldCheck, 
  X, 
  Save, 
  CheckCircle2, 
  AlertTriangle,
  Flame,
  Zap,
  Fuel,
  KeyRound,
  FileText,
  Phone,
  Mail,
  MapPin,
  Layers,
  Crown,
  ExternalLink,
  Check,
  Building,
  User as UserIcon
} from 'lucide-react';

interface AdminManagementHubProps {
  companies: Company[];
  activeCompanyId: string;
  clients: Client[];
  machines: Machine[];
  users: User[];
  parts: Part[];
  onDataChanged: () => void;
  onSwitchCompany?: (companyId: string) => void;
}

export function AdminManagementHub({
  companies,
  activeCompanyId,
  clients,
  machines,
  users,
  parts,
  onDataChanged,
  onSwitchCompany
}: AdminManagementHubProps) {
  const { currentUser, currentCompany } = useAuth();
  const isPlatformSuperAdmin = currentUser?.role === 'SUPERADMIN';
  const [activeTab, setActiveTab] = useState<'EMPRESAS' | 'CLIENTES' | 'MAQUINAS' | 'USUARIOS' | 'REPUESTOS'>(
    isPlatformSuperAdmin ? 'EMPRESAS' : 'MAQUINAS'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlatformSuperAdmin && activeTab === 'EMPRESAS') {
      setActiveTab('MAQUINAS');
    }
  }, [isPlatformSuperAdmin, activeTab]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  // --------------------------------------------------------------------------
  // ESTADOS MODALES: EMPRESA (TENANT SAAS)
  // --------------------------------------------------------------------------
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Partial<Company> | null>(null);

  const handleOpenCompanyModal = (company?: Company) => {
    if (!isPlatformSuperAdmin) return;
    setEditingCompany(
      company
        ? { ...company }
        : {
            name: '',
            cuit: '',
            slug: '',
            address: '',
            contactEmail: '',
            contactPhone: '',
            plan: 'PROFESSIONAL',
            active: true,
            settings: {
              shiftPattern: 'THREE_SHIFTS',
              alertEmails: [],
              lotoAutoTrigger: true,
              allowOfflineSync: true,
              requireSupervisorSignature: true
            }
          }
    );
    setIsCompanyModalOpen(true);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPlatformSuperAdmin) return;
    if (!editingCompany?.name || !editingCompany?.cuit) {
      alert('Por favor ingrese la Razón Social y el CUIT de la empresa.');
      return;
    }
    DataService.saveCompany(editingCompany as any);
    setIsCompanyModalOpen(false);
    showToast(editingCompany.id ? '✅ Empresa actualizada con éxito.' : '✅ Nueva empresa dada de alta.');
    onDataChanged();
  };

  const handleDeleteCompany = (comp: Company) => {
    if (!isPlatformSuperAdmin) return;
    if (companies.length <= 1) {
      alert('No se puede eliminar la única empresa activa en la plataforma.');
      return;
    }
    const assignedMachines = DataService.getMachines(comp.id).length;
    const confirmMsg = assignedMachines > 0 
      ? `La empresa "${comp.name}" tiene ${assignedMachines} autoelevador(es) asociado(s). ¿Confirma su eliminación?`
      : `¿Eliminar la empresa "${comp.name}"?`;

    if (confirm(confirmMsg)) {
      DataService.deleteCompany(comp.id);
      showToast('🗑️ Empresa eliminada.');
      onDataChanged();
    }
  };

  // --------------------------------------------------------------------------
  // ESTADOS MODALES: CLIENTE / SEDE
  // --------------------------------------------------------------------------
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Partial<Client> | null>(null);

  const handleOpenClientModal = (client?: Client) => {
    setEditingClient(
      client 
        ? { ...client } 
        : { 
            companyId: activeCompanyId,
            name: '', 
            cuit: '', 
            address: '', 
            contactName: '', 
            contactPhone: '', 
            contactEmail: '' 
          }
    );
    setIsClientModalOpen(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient?.name || !editingClient?.cuit) {
      alert('Por favor complete la Razón Social y el CUIT.');
      return;
    }
    DataService.saveClient({
      ...editingClient,
      companyId: isPlatformSuperAdmin ? (editingClient.companyId || activeCompanyId) : activeCompanyId
    } as any);
    setIsClientModalOpen(false);
    showToast(editingClient.id ? '✅ Sede / Planta actualizada.' : '✅ Nueva sede registrada para la empresa.');
    onDataChanged();
  };

  const handleDeleteClient = (client: Client) => {
    const assignedCount = machines.filter(m => m.clientId === client.id).length;
    const confirmMsg = assignedCount > 0 
      ? `El cliente "${client.name}" tiene ${assignedCount} autoelevador(es) asignado(s). ¿Confirma la eliminación?`
      : `¿Eliminar la sede / cliente "${client.name}"?`;

    if (confirm(confirmMsg)) {
      DataService.deleteClient(client.id);
      showToast('🗑️ Sede / Cliente eliminado.');
      onDataChanged();
    }
  };

  // --------------------------------------------------------------------------
  // ESTADOS MODALES: MÁQUINA / AUTOELEVADOR
  // --------------------------------------------------------------------------
  const [isMachineModalOpen, setIsMachineModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<Partial<Machine> | null>(null);

  const handleOpenMachineModal = (machine?: Machine) => {
    setEditingMachine(
      machine 
        ? { ...machine } 
        : {
            companyId: activeCompanyId,
            internalCode: '',
            serialNumber: '',
            brand: 'Toyota',
            model: '',
            type: 'COMBUSTION_GLP',
            mastType: 'TRIPLEX',
            capacityKg: 2500,
            currentHours: 0.0,
            clientId: clients[0]?.id || '',
            status: 'OPERATIVO'
          }
    );
    setIsMachineModalOpen(true);
  };

  const handleSaveMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMachine?.internalCode || !editingMachine?.serialNumber) {
      alert('Por favor ingrese el Código Interno y el Número de Serie.');
      return;
    }
    DataService.saveMachine({
      ...editingMachine,
      companyId: isPlatformSuperAdmin ? (editingMachine.companyId || activeCompanyId) : activeCompanyId
    } as any);
    setIsMachineModalOpen(false);
    showToast(editingMachine.id ? '✅ Autoelevador actualizado.' : '✅ Autoelevador registrado en la flota.');
    onDataChanged();
  };

  const handleDeleteMachine = (machine: Machine) => {
    if (confirm(`¿Confirma eliminar de la flota el equipo "${machine.internalCode}"?`)) {
      DataService.deleteMachine(machine.id);
      showToast('🗑️ Autoelevador eliminado de la flota.');
      onDataChanged();
    }
  };

  // --------------------------------------------------------------------------
  // ESTADOS MODALES: USUARIO / PERSONAL
  // --------------------------------------------------------------------------
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);

  const handleOpenUserModal = (user?: User) => {
    setEditingUser(
      user 
        ? { ...user } 
        : {
            companyId: activeCompanyId,
            name: '',
            email: '',
            role: 'OPERADOR',
            phone: '',
            initialPasswordAssignedByAdmin: 'Clave2026!'
          }
    );
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser?.name || !editingUser?.email) {
      alert('Por favor complete Nombre y Correo electrónico.');
      return;
    }
    const safeRole: UserRole =
      !isPlatformSuperAdmin && editingUser.role === 'SUPERADMIN'
        ? 'ADMIN'
        : (editingUser.role || 'OPERADOR');
    const targetCompId = isPlatformSuperAdmin ? (editingUser.companyId || activeCompanyId) : activeCompanyId;
    const targetCompObj = companies.find(c => c.id === targetCompId) || currentCompany;
    const cleanEmail = editingUser.email.trim().toLowerCase();

    if (!editingUser.id) {
      const initPass = (editingUser.initialPasswordAssignedByAdmin || 'Clave2026!').trim();
      if (initPass.length < 4) {
        alert('La contraseña inicial debe tener al menos 4 caracteres.');
        return;
      }

      const draftUser = {
        id: `user-${Date.now()}`,
        companyId: targetCompId,
        name: editingUser.name.trim(),
        email: cleanEmail,
        role: safeRole,
        phone: editingUser.phone?.trim(),
        authProvider: 'CREDENTIALS' as const,
        initialPasswordAssignedByAdmin: initPass
      };

      const inviteRes = await fetch('/api/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: draftUser, company: targetCompObj })
      });
      const inviteData: any = await inviteRes.json();
      if (!inviteRes.ok || !inviteData?.success) {
        alert(inviteData?.error || 'No se pudo enviar el correo de verificación.');
        return;
      }

      DataService.saveUser({
        ...draftUser,
        id: inviteData.userId || draftUser.id,
        active: false
      } as any);
      setIsUserModalOpen(false);
      showToast(`✅ Éxito: enviado correo de verificación a ${cleanEmail}.`);
      onDataChanged();
      return;
    }

    const updated = DataService.saveUser({
      ...editingUser,
      email: cleanEmail,
      role: safeRole,
      companyId: targetCompId
    } as any);
    fetch('/api/users/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: updated, company: targetCompObj })
    }).catch(() => {});
    setIsUserModalOpen(false);
    showToast('✅ Usuario actualizado.');
    onDataChanged();
  };

  const handleDeleteUser = async (user: User) => {
    if (user.id === currentUser?.id) {
      alert('No podés eliminar tu propio usuario.');
      return;
    }
    const isFounder =
      (Boolean(currentCompany?.contactEmail) &&
        user.email.toLowerCase() === currentCompany.contactEmail.toLowerCase()) ||
      (Boolean(currentCompany?.ownerUserId) && user.id === currentCompany.ownerUserId);
    if (isFounder) {
      alert('No se puede eliminar al fundador / titular de la empresa.');
      return;
    }
    if (confirm(`¿Desactivar y dar de baja a "${user.name}" (${user.email})? No podrá ingresar más salvo que sea verificado nuevamente.`)) {
      const res = await fetch('/api/users/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REMOVE_FROM_COMPANY',
          userId: user.id,
          email: user.email,
          companyId: user.companyId || activeCompanyId
        })
      });
      const data: any = await res.json();
      if (!res.ok && res.status !== 404) {
        alert(data?.error || 'No se pudo desactivar al usuario en Supabase.');
        return;
      }
      DataService.deleteUser(user.id);
      showToast('🗑️ Usuario desactivado y dado de baja.');
      onDataChanged();
    }
  };

  // --------------------------------------------------------------------------
  // ESTADOS MODALES: REPUESTO
  // --------------------------------------------------------------------------
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Partial<Part> | null>(null);

  const handleOpenPartModal = (part?: Part) => {
    setEditingPart(
      part 
        ? { ...part } 
        : {
            companyId: activeCompanyId,
            sku: '',
            name: '',
            category: 'FILTRO',
            stockQuantity: 10,
            minStockAlert: 3,
            unitCost: 0,
            location: 'Depósito Central'
          }
    );
    setIsPartModalOpen(true);
  };

  const handleSavePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPart?.sku || !editingPart?.name) {
      alert('Por favor ingrese el SKU y la Descripción del repuesto.');
      return;
    }
    DataService.savePart({
      ...editingPart,
      companyId: isPlatformSuperAdmin ? (editingPart.companyId || activeCompanyId) : activeCompanyId
    } as any);
    setIsPartModalOpen(false);
    showToast(editingPart.id ? '✅ Repuesto actualizado.' : '✅ Repuesto incorporado al catálogo.');
    onDataChanged();
  };

  const handleDeletePart = (part: Part) => {
    if (confirm(`¿Eliminar repuesto "${part.name}" (${part.sku})?`)) {
      DataService.deletePart(part.id);
      showToast('🗑️ Repuesto eliminado.');
      onDataChanged();
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* -------------------------------------------------------------------- */}
      {/* HEADER DE ADMINISTRACIÓN DE EMPRESA */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-indigo-400 flex-shrink-0" />
              <span className="truncate">
                {isPlatformSuperAdmin ? 'Administración de Empresas' : `Administración · ${currentCompany.name}`}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {isPlatformSuperAdmin
                ? 'Gestione empresas adheridas, flota de autoelevadores, personal y repuestos.'
                : 'Gestione sus plantas o sedes, flota de autoelevadores, personal y stock de repuestos.'}
            </p>
          </div>

          {/* Selector de Pestañas de Gestión (sin desborde en móvil) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
            {isPlatformSuperAdmin && (
              <button
                onClick={() => setActiveTab('EMPRESAS')}
                className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl transition-all ${
                  activeTab === 'EMPRESAS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building className="w-4 h-4 text-purple-300 flex-shrink-0" />
                <span>Empresas ({companies.length})</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('MAQUINAS')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl transition-all ${
                activeTab === 'MAQUINAS'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Truck className="w-4 h-4 flex-shrink-0" />
              <span>Flota ({machines.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('CLIENTES')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl transition-all ${
                activeTab === 'CLIENTES'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4 flex-shrink-0" />
              <span>Plantas ({clients.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('USUARIOS')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl transition-all ${
                activeTab === 'USUARIOS'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 flex-shrink-0" />
              <span>Personal ({users.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('REPUESTOS')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl transition-all ${
                activeTab === 'REPUESTOS'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Package className="w-4 h-4 flex-shrink-0" />
              <span>Repuestos ({parts.length})</span>
            </button>
          </div>
        </div>

        {/* Feedback toast */}
        {feedback && (
          <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-600 rounded-xl text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* SECCIÓN 0: GESTIÓN DE EMPRESAS (SOLO SUPERADMIN) */}
      {/* -------------------------------------------------------------------- */}
      {isPlatformSuperAdmin && activeTab === 'EMPRESAS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building className="w-5 h-5 text-purple-400" />
                <span>Empresas Adheridas</span>
              </h2>
              <p className="text-xs text-slate-400">
                Cada empresa cuenta con su parque de autoelevadores, operadores, checklists y OTs completamente aislados.
              </p>
            </div>
            <button
              onClick={() => handleOpenCompanyModal()}
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Empresa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map(comp => {
              const compMachines = DataService.getMachines(comp.id);
              const compUsers = DataService.getUsers(comp.id).filter(u => u.role !== 'SUPERADMIN');
              const compChecklists = DataService.getChecklists(comp.id);
              const isActive = comp.id === activeCompanyId;

              return (
                <div
                  key={comp.id}
                  className={`relative bg-slate-900 rounded-2xl p-5 space-y-4 flex flex-col justify-between transition-all ${
                    isActive 
                      ? 'border-2 border-purple-500 shadow-xl shadow-purple-500/10' 
                      : 'border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Badge de Empresa Activa */}
                  {isActive && (
                    <div className="absolute -top-3 right-4 bg-purple-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-purple-400">
                      <Check className="w-3 h-3" /> En Vista Activa
                    </div>
                  )}

                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        comp.plan === 'ENTERPRISE'
                          ? 'bg-purple-950/80 text-purple-300 border-purple-700'
                          : comp.plan === 'PROFESSIONAL'
                          ? 'bg-blue-950/80 text-blue-300 border-blue-700'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}>
                        Plan {comp.plan}
                      </span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        CUIT: {comp.cuit}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-purple-400 font-black text-lg overflow-hidden flex-shrink-0">
                        {comp.logoUrl ? (
                          <img src={comp.logoUrl} alt={comp.name} className="w-full h-full object-cover" />
                        ) : (
                          comp.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white leading-tight">
                          {comp.name}
                        </h4>
                        <span className="text-[10px] text-purple-400 font-mono">
                          slug: /{comp.slug}
                        </span>
                      </div>
                    </div>

                    {comp.address && (
                      <p className="text-xs text-slate-400 mt-2 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span className="truncate">{comp.address}</span>
                      </p>
                    )}

                    {/* Métricas de recursos */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800 text-center">
                      <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                        <div className="text-sm font-bold text-amber-400">{compMachines.length}</div>
                        <div className="text-[10px] text-slate-400">Flota</div>
                      </div>
                      <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                        <div className="text-sm font-bold text-blue-400">{compUsers.length}</div>
                        <div className="text-[10px] text-slate-400">Personal</div>
                      </div>
                      <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                        <div className="text-sm font-bold text-emerald-400">{compChecklists.length}</div>
                        <div className="text-[10px] text-slate-400">Checklists</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    {!isActive ? (
                      <button
                        onClick={() => {
                          if (onSwitchCompany) {
                            onSwitchCompany(comp.id);
                            showToast(`🏢 Conmutado a empresa "${comp.name}".`);
                          }
                        }}
                        type="button"
                        className="px-3 py-1.5 bg-slate-800 hover:bg-purple-600 hover:text-white text-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Activar Vista</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Operando aquí
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenCompanyModal(comp)}
                        type="button"
                        className="p-1.5 text-slate-400 hover:text-purple-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Editar empresa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCompany(comp)}
                        type="button"
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Eliminar empresa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SECCIÓN 1: GESTIÓN DE CLIENTES / SEDES */}
      {/* -------------------------------------------------------------------- */}
      {activeTab === 'CLIENTES' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-400" />
                <span>Sedes y Plantas Industriales</span>
              </h2>
              <p className="text-xs text-slate-400">
                Instalaciones y naves donde operan los autoelevadores de la empresa activa.
              </p>
            </div>
            <button
              onClick={() => handleOpenClientModal()}
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Sede</span>
            </button>
          </div>

          {clients.length === 0 ? (
            <div className="bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 text-indigo-400 mx-auto flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No hay sedes registradas para esta empresa</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Registre las naves, depósitos o plantas cliente donde operan los autoelevadores.
              </p>
              <button
                onClick={() => handleOpenClientModal()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Primer Sede</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {clients.map(client => {
                const assignedMachines = machines.filter(m => m.clientId === client.id);
                return (
                  <div
                    key={client.id}
                    className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
                          CUIT: {client.cuit}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                          {assignedMachines.length} equipo(s)
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white leading-snug">
                        {client.name}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span className="truncate">{client.address || 'Sin dirección registrada'}</span>
                      </p>
                      {client.contactName && (
                        <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-300 space-y-1">
                          <div className="font-semibold">{client.contactName}</div>
                          {client.contactPhone && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-500" /> {client.contactPhone}
                            </div>
                          )}
                          {client.contactEmail && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-500" /> {client.contactEmail}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenClientModal(client)}
                        type="button"
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Editar sede"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClient(client)}
                        type="button"
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Eliminar sede"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SECCIÓN 2: GESTIÓN DE FLOTA / AUTOELEVADORES */}
      {/* -------------------------------------------------------------------- */}
      {activeTab === 'MAQUINAS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-400" />
                <span>Flota de Autoelevadores</span>
              </h2>
              <p className="text-xs text-slate-400">
                Alta, edición y control de horómetros de cada unidad asignada a esta empresa.
              </p>
            </div>
            <button
              onClick={() => handleOpenMachineModal()}
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-amber-600/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Autoelevador</span>
            </button>
          </div>

          {machines.length === 0 ? (
            <div className="bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 text-amber-400 mx-auto flex items-center justify-center">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Ningún vehículo cargado en la flota de esta empresa</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Registre el primer autoelevador con su horómetro real para activar los checklists diarios y alertas preventivas.
              </p>
              <button
                onClick={() => handleOpenMachineModal()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Dar de Alta Primer Autoelevador</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {machines.map(machine => (
                <div
                  key={machine.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-mono text-sm font-black text-amber-400">
                        {machine.internalCode}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        machine.status === 'OPERATIVO'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : machine.status === 'EN_REPARACION'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-red-950 text-red-300 border border-red-800'
                      }`}>
                        {machine.status === 'OPERATIVO' && '● Operativo'}
                        {machine.status === 'EN_REPARACION' && '▲ En Taller'}
                        {machine.status === 'INACTIVO' && '■ Inactivo'}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-200">
                      {machine.brand} {machine.model}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      S/N: {machine.serialNumber}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Horómetro:</span>
                        <span className="font-mono font-bold text-white text-sm">
                          {machine.currentHours.toFixed(1)} hs
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Capacidad:</span>
                        <span className="font-bold text-slate-300">
                          {machine.capacityKg} kg
                        </span>
                      </div>
                    </div>

                    {machine.client && (
                      <div className="mt-2 text-[11px] text-indigo-300 flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-indigo-400" />
                        <span>{machine.client.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenMachineModal(machine)}
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Editar autoelevador"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteMachine(machine)}
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Eliminar autoelevador"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SECCIÓN 3: GESTIÓN DE PERSONAL / USUARIOS */}
      {/* -------------------------------------------------------------------- */}
      {activeTab === 'USUARIOS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <span>Personal y Operadores Habilitados</span>
              </h2>
              <p className="text-xs text-slate-400">
                Usuarios con credencial y acceso al sistema en esta empresa.
              </p>
            </div>
            <button
              onClick={() => handleOpenUserModal()}
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Usuario</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map(user => (
              <div
                key={user.id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 flex-shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">
                        {user.name}
                      </h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                        user.role === 'SUPERADMIN'
                          ? 'bg-purple-950 text-purple-300 border border-purple-800'
                          : user.role === 'ADMIN'
                          ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                          : user.role === 'COORDINADOR'
                          ? 'bg-blue-950 text-blue-300 border border-blue-800'
                          : user.role === 'TECNICO'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}>
                        {user.role}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        <span>{user.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenUserModal(user)}
                    type="button"
                    className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                    title="Editar usuario"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {user.role !== 'SUPERADMIN' && (
                    <button
                      onClick={() => handleDeleteUser(user)}
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Eliminar usuario"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SECCIÓN 4: GESTIÓN DE REPUESTOS */}
      {/* -------------------------------------------------------------------- */}
      {activeTab === 'REPUESTOS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-400" />
                <span>Catálogo de Repuestos y Stock</span>
              </h2>
              <p className="text-xs text-slate-400">
                Insumos, filtros y fluidos para imputación en órdenes de servicio técnico.
              </p>
            </div>
            <button
              onClick={() => handleOpenPartModal()}
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Repuesto</span>
            </button>
          </div>

          {parts.length === 0 ? (
            <div className="bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 text-emerald-400 mx-auto flex items-center justify-center">
                <Package className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No hay repuestos cargados</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Incorpore filtros, aceites y componentes para descontar inventario en cada service.
              </p>
              <button
                onClick={() => handleOpenPartModal()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Primer Repuesto</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {parts.map(part => (
                <div
                  key={part.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700">
                        {part.sku}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {part.category}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">
                      {part.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Ubicación: {part.location || 'Depósito Central'}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Stock Disponible:</span>
                        <span className={`font-mono font-bold text-sm ${
                          part.stockQuantity <= part.minStockAlert ? 'text-red-400' : 'text-white'
                        }`}>
                          {part.stockQuantity} un.
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Costo Ref.:</span>
                        <span className="font-bold text-slate-300 font-mono">
                          ${part.unitCost.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenPartModal(part)}
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Editar repuesto"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePart(part)}
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Eliminar repuesto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* MODAL: EMPRESA (SOLO SUPERADMIN) */}
      {/* -------------------------------------------------------------------- */}
      {isPlatformSuperAdmin && isCompanyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Building className="w-5 h-5 text-purple-400" />
                <span>{editingCompany?.id ? 'Editar Empresa' : 'Alta de Empresa (Tenant)'}</span>
              </h3>
              <button
                onClick={() => setIsCompanyModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-300 block mb-1">Razón Social *</label>
                <input
                  type="text"
                  required
                  value={editingCompany?.name || ''}
                  onChange={e => setEditingCompany(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej: Logística Andreani S.A."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">CUIT *</label>
                  <input
                    type="text"
                    required
                    value={editingCompany?.cuit || ''}
                    onChange={e => setEditingCompany(prev => ({ ...prev, cuit: e.target.value }))}
                    placeholder="30-12345678-9"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Slug / Identificador</label>
                  <input
                    type="text"
                    value={editingCompany?.slug || ''}
                    onChange={e => setEditingCompany(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-') }))}
                    placeholder="ej: andreani"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Email de Contacto</label>
                  <input
                    type="email"
                    value={editingCompany?.contactEmail || ''}
                    onChange={e => setEditingCompany(prev => ({ ...prev, contactEmail: e.target.value }))}
                    placeholder="contacto@empresa.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Plan de Suscripción</label>
                  <select
                    value={editingCompany?.plan || 'PROFESSIONAL'}
                    onChange={e => setEditingCompany(prev => ({ ...prev, plan: e.target.value as CompanySubscriptionPlan }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs"
                  >
                    <option value="STARTER">Starter</option>
                    <option value="PROFESSIONAL">Professional</option>
                    <option value="ENTERPRISE">Enterprise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Dirección de Base / Planta Central</label>
                <input
                  type="text"
                  value={editingCompany?.address || ''}
                  onChange={e => setEditingCompany(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Ej: Ruta 9 Km 37, Benavídez"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">URL de Logo (Opcional)</label>
                <input
                  type="url"
                  value={editingCompany?.logoUrl || ''}
                  onChange={e => setEditingCompany(prev => ({ ...prev, logoUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCompanyModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Empresa</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* MODAL: SEDE / CLIENTE */}
      {/* -------------------------------------------------------------------- */}
      {isClientModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-400" />
                <span>{editingClient?.id ? 'Editar Sede / Cliente' : 'Alta de Sede / Planta'}</span>
              </h3>
              <button
                onClick={() => setIsClientModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="space-y-3 text-xs">
              {isPlatformSuperAdmin && (
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Empresa Titular</label>
                  <select
                    value={editingClient?.companyId || activeCompanyId}
                    onChange={e => setEditingClient(prev => ({ ...prev, companyId: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold"
                  >
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-300 block mb-1">Nombre de la Sede / Planta *</label>
                <input
                  type="text"
                  required
                  value={editingClient?.name || ''}
                  onChange={e => setEditingClient(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej: Nave Central Zárate"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">CUIT *</label>
                  <input
                    type="text"
                    required
                    value={editingClient?.cuit || ''}
                    onChange={e => setEditingClient(prev => ({ ...prev, cuit: e.target.value }))}
                    placeholder="30-71234567-8"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={editingClient?.contactPhone || ''}
                    onChange={e => setEditingClient(prev => ({ ...prev, contactPhone: e.target.value }))}
                    placeholder="+54 11 ..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Dirección Física</label>
                <input
                  type="text"
                  value={editingClient?.address || ''}
                  onChange={e => setEditingClient(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Calle, Número, Localidad"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Persona de Contacto</label>
                  <input
                    type="text"
                    value={editingClient?.contactName || ''}
                    onChange={e => setEditingClient(prev => ({ ...prev, contactName: e.target.value }))}
                    placeholder="Nombre y Apellido"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Email de Contacto</label>
                  <input
                    type="email"
                    value={editingClient?.contactEmail || ''}
                    onChange={e => setEditingClient(prev => ({ ...prev, contactEmail: e.target.value }))}
                    placeholder="contacto@planta.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Sede</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* MODAL: MÁQUINA / AUTOELEVADOR */}
      {/* -------------------------------------------------------------------- */}
      {isMachineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-400" />
                <span>{editingMachine?.id ? 'Editar Autoelevador' : 'Alta de Autoelevador en Flota'}</span>
              </h3>
              <button
                onClick={() => setIsMachineModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMachine} className="space-y-3 text-xs">
              <div className={`grid gap-2 ${isPlatformSuperAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {isPlatformSuperAdmin && (
                  <div>
                    <label className="font-bold text-slate-300 block mb-1">Empresa Titular</label>
                    <select
                      value={editingMachine?.companyId || activeCompanyId}
                      onChange={e => setEditingMachine(prev => ({ ...prev, companyId: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-bold"
                    >
                      {companies.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Planta / Sede Asignada</label>
                  <select
                    value={editingMachine?.clientId || ''}
                    onChange={e => setEditingMachine(prev => ({ ...prev, clientId: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs"
                  >
                    <option value="">Sin planta asignada</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Código Interno de Flota *</label>
                  <input
                    type="text"
                    required
                    value={editingMachine?.internalCode || ''}
                    onChange={e => setEditingMachine(prev => ({ ...prev, internalCode: e.target.value.toUpperCase() }))}
                    placeholder="Ej: HYSTER Nº 8"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Número de Serie / Chasis *</label>
                  <input
                    type="text"
                    required
                    value={editingMachine?.serialNumber || ''}
                    onChange={e => setEditingMachine(prev => ({ ...prev, serialNumber: e.target.value.toUpperCase() }))}
                    placeholder="Ej: D177B04821K"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Marca</label>
                  <input
                    type="text"
                    required
                    value={editingMachine?.brand || ''}
                    onChange={e => setEditingMachine(prev => ({ ...prev, brand: e.target.value }))}
                    placeholder="Toyota, Hyster, Linde, Yale"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Modelo</label>
                  <input
                    type="text"
                    required
                    value={editingMachine?.model || ''}
                    onChange={e => setEditingMachine(prev => ({ ...prev, model: e.target.value }))}
                    placeholder="Ej: H50FT"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Motor / Energía</label>
                  <select
                    value={editingMachine?.type || 'COMBUSTION_GLP'}
                    onChange={e => setEditingMachine(prev => ({ ...prev, type: e.target.value as MachineFuelType }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs"
                  >
                    <option value="COMBUSTION_GLP">Gas GLP</option>
                    <option value="ELECTRICO">Eléctrico</option>
                    <option value="DIESEL">Diésel</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Capacidad (kg)</label>
                  <input
                    type="number"
                    value={editingMachine?.capacityKg || 2500}
                    onChange={e => setEditingMachine(prev => ({ ...prev, capacityKg: parseInt(e.target.value) || 2500 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Horómetro Actual</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMachine?.currentHours || 0}
                    onChange={e => setEditingMachine(prev => ({ ...prev, currentHours: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-mono font-bold text-amber-400"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMachineModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Autoelevador</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* MODAL: USUARIO / PERSONAL */}
      {/* -------------------------------------------------------------------- */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <span>{editingUser?.id ? 'Editar Personal' : 'Alta de Personal / Operador'}</span>
              </h3>
              <button
                onClick={() => setIsUserModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3 text-xs">
              <div className={`grid gap-2 ${isPlatformSuperAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {isPlatformSuperAdmin && (
                  <div>
                    <label className="font-bold text-slate-300 block mb-1">Empresa Asignada</label>
                    <select
                      value={editingUser?.companyId || activeCompanyId}
                      onChange={e => setEditingUser(prev => ({ ...prev, companyId: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-bold"
                    >
                      {companies.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Rol Operativo *</label>
                  <select
                    value={editingUser?.role || 'OPERADOR'}
                    onChange={e => setEditingUser(prev => ({ ...prev, role: e.target.value as UserRole }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs"
                  >
                    <option value="OPERADOR">Operador de Autoelevador</option>
                    <option value="TECNICO">Técnico Mecánico</option>
                    <option value="COORDINADOR">Coordinador de Taller</option>
                    <option value="ADMIN">Administrador de Empresa</option>
                    {isPlatformSuperAdmin && (
                      <option value="SUPERADMIN">Administrador Plataforma</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Nombre y Apellido *</label>
                <input
                  type="text"
                  required
                  value={editingUser?.name || ''}
                  onChange={e => setEditingUser(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej: Diego Noriega"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={editingUser?.email || ''}
                    onChange={e => setEditingUser(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="usuario@empresa.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={editingUser?.phone || ''}
                    onChange={e => setEditingUser(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+54 11 ..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              {!editingUser?.id && (
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Contraseña Inicial Asignada</label>
                  <input
                    type="text"
                    value={editingUser?.initialPasswordAssignedByAdmin || 'Clave2026!'}
                    onChange={e => setEditingUser(prev => ({ ...prev, initialPasswordAssignedByAdmin: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Usuario</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* MODAL: REPUESTO */}
      {/* -------------------------------------------------------------------- */}
      {isPartModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-400" />
                <span>{editingPart?.id ? 'Editar Repuesto' : 'Alta de Repuesto / Insumo'}</span>
              </h3>
              <button
                onClick={() => setIsPartModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">SKU / Código Pieza *</label>
                  <input
                    type="text"
                    required
                    value={editingPart?.sku || ''}
                    onChange={e => setEditingPart(prev => ({ ...prev, sku: e.target.value.toUpperCase() }))}
                    placeholder="Ej: FLT-ACE-01"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Categoría</label>
                  <select
                    value={editingPart?.category || 'FILTRO'}
                    onChange={e => setEditingPart(prev => ({ ...prev, category: e.target.value as PartCategory }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs"
                  >
                    <option value="FILTRO">Filtro</option>
                    <option value="FLUIDO">Fluido / Aceite</option>
                    <option value="HIDRAULICA">Hidráulica</option>
                    <option value="ELECTRICO">Eléctrico</option>
                    <option value="TRACCION">Tracción / Cadenas</option>
                    <option value="FRENOS">Frenos</option>
                    <option value="BATERIA">Batería</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">Descripción del Repuesto *</label>
                <input
                  type="text"
                  required
                  value={editingPart?.name || ''}
                  onChange={e => setEditingPart(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej: Filtro de Aceite Motor Hyster H50FT"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Stock Actual</label>
                  <input
                    type="number"
                    value={editingPart?.stockQuantity || 0}
                    onChange={e => setEditingPart(prev => ({ ...prev, stockQuantity: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    value={editingPart?.minStockAlert || 3}
                    onChange={e => setEditingPart(prev => ({ ...prev, minStockAlert: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-300 block mb-1">Costo Unitario ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingPart?.unitCost || 0}
                    onChange={e => setEditingPart(prev => ({ ...prev, unitCost: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPartModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Repuesto</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
