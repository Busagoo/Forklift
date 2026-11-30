'use client';

// ==============================================================================
// GESTOR MOBILE-FIRST DE EMPLEADOS, PUESTOS Y ACCESOS POR EMPRESA (SELF-SERVICE)
// Permite que cada empresa que pagó su suscripción agregue empleados, asigne
// puestos (Operador, Técnico, Coordinador, Co-Admin) y revoque accesos desde el móvil.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { User, UserRole, Company, SAAS_PLAN_CATALOG } from '../../types/gmao';
import { DataService } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Mail,
  Phone,
  CheckCircle2,
  Ban,
  Pencil,
  Trash2,
  X,
  Briefcase,
  Crown,
  Wrench,
  ClipboardCheck,
  HardHat,
  Info,
  AlertTriangle,
  User as UserIcon
} from 'lucide-react';

interface RoleDescriptor {
  role: UserRole;
  label: string;
  shortDesc: string;
  badgeClass: string;
  icon: React.ReactNode;
}

const COMPANY_ASSIGNABLE_ROLES: RoleDescriptor[] = [
  {
    role: 'OPERADOR',
    label: 'Operador de Autoelevador',
    shortDesc: 'App móvil: escanea QR, hace Planilla 23 pts / SRT 960 y saca fotos.',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    icon: <HardHat className="w-4 h-4 text-emerald-400" />
  },
  {
    role: 'TECNICO',
    label: 'Técnico Mecánico / Taller',
    shortDesc: 'Recibe bloqueos LOTO, ejecuta OTs, carga repuestos y libera equipos.',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-700',
    icon: <Wrench className="w-4 h-4 text-amber-400" />
  },
  {
    role: 'COORDINADOR',
    label: 'Coordinador / Jefe de Planta / HyS',
    shortDesc: 'Audita checklists, ve fotos, imprime actas SRT, despacha OTs y baja Excel.',
    badgeClass: 'bg-blue-950 text-blue-300 border-blue-700',
    icon: <ClipboardCheck className="w-4 h-4 text-blue-400" />
  },
  {
    role: 'ADMIN',
    label: 'Administrador de Empresa (Socio)',
    shortDesc: 'Control total: alta de empleados, puestos, flota, sedes y suscripción.',
    badgeClass: 'bg-indigo-950 text-indigo-300 border-indigo-700',
    icon: <Crown className="w-4 h-4 text-indigo-400" />
  }
];

interface MobileTeamAccessManagerProps {
  company: Company;
  users: User[];
  machinesCount: number;
  onUsersChanged: () => void;
}

export const MobileTeamAccessManager: React.FC<MobileTeamAccessManagerProps> = ({
  company,
  users,
  machinesCount,
  onUsersChanged
}) => {
  const { currentUser, createUserByAdmin } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Campos del formulario móvil
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dni, setDni] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [role, setRole] = useState<UserRole>('OPERADOR');
  const [authProvider, setAuthProvider] = useState<'GOOGLE' | 'CREDENTIALS'>('CREDENTIALS');
  const [initialPassword, setInitialPassword] = useState('Turno2026!');

  const [remoteUsers, setRemoteUsers] = useState<User[] | null>(null);

  const fetchCompanyUsersFromCloud = async () => {
    if (!company?.id) return;
    try {
      const res = await fetch(`/api/users/manage?companyId=${encodeURIComponent(company.id)}`);
      const data: any = await res.json();
      if (res.ok && data?.success && Array.isArray(data.users)) {
        setRemoteUsers(data.users);
      }
    } catch {
      // Fallback a props locales si está offline
    }
  };

  useEffect(() => {
    fetchCompanyUsersFromCloud();
  }, [company?.id, users.length]);

  const effectiveUsers = remoteUsers ?? users;
  const companyUsers = effectiveUsers.filter(
    u => u.role !== 'SUPERADMIN' && u.companyId === company.id
  );
  const planSpec = SAAS_PLAN_CATALOG[company.plan] || SAAS_PLAN_CATALOG.PROFESSIONAL;
  const maxUsers = company.maxUsers ?? planSpec.maxUsers;
  const maxMachines = company.maxMachines ?? planSpec.maxMachines;
  const usagePct = Math.min(100, Math.round((companyUsers.length / maxUsers) * 100));

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setDni('');
    setPhone('');
    setJobTitle('Chofer de Autoelevador');
    setRole('OPERADOR');
    setAuthProvider('CREDENTIALS');
    setInitialPassword('Turno2026!');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setDni(u.dni || '');
    setPhone(u.phone || '');
    setJobTitle(u.jobTitle || '');
    setRole(u.role);
    setAuthProvider(u.authProvider);
    setInitialPassword(u.initialPasswordAssignedByAdmin || 'Turno2026!');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !email.trim()) {
      setFormError('Nombre y correo electrónico son obligatorios.');
      return;
    }

    try {
      if (editingUser) {
        const updatedEmp = DataService.saveUser({
          ...editingUser,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          dni: dni.trim(),
          phone: phone.trim(),
          jobTitle: jobTitle.trim(),
          role,
          authProvider,
          initialPasswordAssignedByAdmin: initialPassword
        });
        fetch('/api/users/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user: updatedEmp, company })
        }).catch(() => {});
        showToast(`✅ Puesto y datos de ${name} actualizados.`);
      } else {
        setIsSaving(true);
        const createdUser = await createUserByAdmin({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role,
          companyId: company.id,
          phone: phone.trim(),
          dni: dni.trim(),
          jobTitle: jobTitle.trim(),
          authProvider: 'CREDENTIALS',
          initialPassword,
          pendingVerification: true
        });

        const inviteRes = await fetch('/api/users/invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user: createdUser, company })
        });
        const inviteData: any = await inviteRes.json();

        if (!inviteRes.ok || !inviteData.success) {
          DataService.deleteUser(createdUser.id);
          setFormError(inviteData?.error || 'No se pudo enviar el correo de verificación.');
          setIsSaving(false);
          return;
        }

        showToast(`✅ Éxito: enviado correo de verificación a ${email.trim().toLowerCase()}.`);
      }

      setIsSaving(false);
      setIsModalOpen(false);
      await fetchCompanyUsersFromCloud();
      onUsersChanged();
    } catch (err: any) {
      setIsSaving(false);
      setFormError(err?.message || 'Error guardando empleado.');
    }
  };

  const isCompanyFounder = (u: User) =>
    (Boolean(company.contactEmail) && u.email.toLowerCase() === company.contactEmail.toLowerCase()) ||
    (Boolean(company.ownerUserId) && u.id === company.ownerUserId);

  const handleToggleActive = async (u: User) => {
    if (u.id === currentUser?.id) {
      alert('No podés suspender tu propia cuenta activa.');
      return;
    }
    if (isCompanyFounder(u)) {
      alert('No se puede suspender al fundador / titular de la empresa.');
      return;
    }
    const nextActive = !u.active;
    const res = await fetch('/api/users/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'TOGGLE_ACTIVE',
        userId: u.id,
        email: u.email,
        companyId: company.id,
        active: nextActive
      })
    });
    const data: any = await res.json();
    if (!res.ok || !data?.success) {
      alert(data?.error || 'No se pudo actualizar el estado del empleado.');
      return;
    }
    DataService.saveUser({
      ...u,
      active: nextActive
    });
    showToast(u.active ? `🚫 Acceso suspendido para ${u.name}.` : `✅ Acceso reactivado para ${u.name}.`);
    await fetchCompanyUsersFromCloud();
    onUsersChanged();
  };

  const handleQuickRoleChange = async (u: User, newRole: UserRole) => {
    if (u.id === currentUser?.id && newRole !== 'ADMIN') {
      alert('No podés quitarte el rol ADMIN a vos mismo.');
      return;
    }
    if (isCompanyFounder(u) && newRole !== 'ADMIN') {
      alert('No se puede cambiar el rol ADMIN al fundador de la empresa.');
      return;
    }
    const res = await fetch('/api/users/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CHANGE_ROLE',
        userId: u.id,
        email: u.email,
        companyId: company.id,
        role: newRole
      })
    });
    const data: any = await res.json();
    if (!res.ok || !data?.success) {
      alert(data?.error || 'No se pudo cambiar el rol del empleado.');
      return;
    }
    DataService.saveUser({
      ...u,
      role: newRole
    });
    showToast(`🔄 Puesto de ${u.name} cambiado a ${newRole}.`);
    await fetchCompanyUsersFromCloud();
    onUsersChanged();
  };

  const handleDeleteEmployee = async (u: User) => {
    if (u.id === currentUser?.id) {
      alert('No podés eliminar tu propio usuario.');
      return;
    }
    if (isCompanyFounder(u)) {
      alert('No se puede eliminar al fundador / titular de la empresa.');
      return;
    }
    if (confirm(`¿Dar de baja el acceso de ${u.name} (${u.email}) de esta empresa? No podrá ingresar más a menos que sea verificado nuevamente.`)) {
      const res = await fetch('/api/users/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REMOVE_FROM_COMPANY',
          userId: u.id,
          email: u.email,
          companyId: company.id
        })
      });
      const data: any = await res.json();
      if (!res.ok || !data?.success) {
        alert(data?.error || 'No se pudo dar de baja al empleado.');
        return;
      }
      DataService.deleteUser(u.id);
      showToast(`🗑️ Usuario ${u.name} dado de baja y desactivado.`);
      await fetchCompanyUsersFromCloud();
      onUsersChanged();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {toast && (
        <div className="fixed top-16 right-4 left-4 sm:left-auto z-50 px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-2xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TARJETA DE PLAN Y CUPOS DE EMPRESA */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                ✓ Suscripción {company.subscriptionStatus || 'ACTIVE'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                Plan {company.plan}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white mt-1.5 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              <span>Mi Equipo & Control de Puestos</span>
            </h1>
            <p className="text-xs text-slate-400">
              Agregá a tus operadores, técnicos o supervisores. Recibirán un correo de verificación en 2 pasos y heredan tu suscripción sin pagar.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-[0.98] transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Agregar Empleado</span>
          </button>
        </div>

        {/* Barra de Cupos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-semibold">Empleados Habilitados</span>
              <span className="font-mono font-black text-white">
                {companyUsers.length} / {maxUsers >= 999 ? 'Ilimitados' : maxUsers}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePct >= 90 ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400 font-semibold block">Flota Activa (Cupo Plan)</span>
              <span className="text-[11px] text-slate-500">CUIT: {company.cuit}</span>
            </div>
            <span className="font-mono font-black text-amber-400 text-sm">
              {machinesCount} / {maxMachines >= 999 ? '∞' : maxMachines} eq.
            </span>
          </div>
        </div>
      </div>

      {/* GUÍA RÁPIDA DE PUESTOS Y PERMISOS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {COMPANY_ASSIGNABLE_ROLES.map(r => (
          <div
            key={r.role}
            className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3.5 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center flex-shrink-0">
              {r.icon}
            </div>
            <div>
              <div className="text-xs font-bold text-white">{r.label}</div>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{r.shortDesc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* LISTA DE EMPLEADOS (DISEÑO DE TARJETAS TÁCTILES PARA MÓVIL) */}
      <div className="space-y-3">
        {companyUsers.length === 0 ? (
          <div className="bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-8 text-center space-y-3">
            <Users className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-white">Todavía no agregaste empleados</p>
            <p className="text-xs text-slate-400">
              Tocá &quot;+ Agregar Empleado&quot; para habilitar a tu primer operador o técnico.
            </p>
          </div>
        ) : (
          companyUsers.map(u => {
            const roleMeta =
              COMPANY_ASSIGNABLE_ROLES.find(r => r.role === u.role) || COMPANY_ASSIGNABLE_ROLES[0];
            const isSelf = u.id === currentUser?.id;
            const isFounder = isCompanyFounder(u);

            return (
              <div
                key={u.id}
                className={`bg-slate-900 border rounded-3xl p-4 space-y-3 transition-all ${
                  u.active
                    ? 'border-slate-800'
                    : 'border-red-900/60 bg-red-950/10 opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 flex-shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-white truncate">{u.name}</h3>
                        {isFounder && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black uppercase">
                            Fundador
                          </span>
                        )}
                        {isSelf && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold uppercase">
                            Vos
                          </span>
                        )}
                        {!u.active && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-600 text-white font-black uppercase">
                            Suspendido
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-indigo-300 font-semibold flex items-center gap-1 mt-0.5">
                        <Briefcase className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{u.jobTitle || roleMeta.label}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap mt-1">
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3" /> {u.email}
                        </span>
                        {u.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {u.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-1 rounded-xl border text-[10px] font-black uppercase flex-shrink-0 ${roleMeta.badgeClass}`}
                  >
                    {u.role}
                  </span>
                </div>

                {/* Controles rápidos móviles: Cambiar Puesto / Suspender / Editar */}
                <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 whitespace-nowrap">
                      Puesto:
                    </label>
                    <select
                      value={u.role}
                      disabled={isSelf || isFounder}
                      onChange={e => handleQuickRoleChange(u, e.target.value as UserRole)}
                      className="flex-1 sm:max-w-[220px] px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                    >
                      <option value="OPERADOR">Operador Autoelevador</option>
                      <option value="TECNICO">Técnico Mecánico</option>
                      <option value="COORDINADOR">Coordinador / HyS</option>
                      <option value="ADMIN">Administrador (Socio)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => openEditModal(u)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {!isSelf && !isFounder && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                            u.active
                              ? 'bg-amber-950/50 border-amber-800/80 text-amber-300 hover:bg-amber-900/60'
                              : 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>{u.active ? 'Suspender' : 'Activar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteEmployee(u)}
                          className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/50"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL PARA AGREGAR / EDITAR EMPLEADO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-0 sm:p-4">
          <div className="bg-slate-900 border-t sm:border border-slate-700 rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92dvh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-black text-white">
                  {editingUser ? 'Editar Empleado y Puesto' : 'Dar de Alta Empleado'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800 text-xs text-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEmployee} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-400 mb-1">
                  Nombre y Apellido Completo *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ej. Carlos Alberto Noriega"
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-400 mb-1">
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="carlos.noriega@empresa.com"
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-400 mb-1">DNI</label>
                  <input
                    type="text"
                    value={dni}
                    onChange={e => setDni(e.target.value)}
                    placeholder="34.123.456"
                    className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-400 mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+54 9 11..."
                    className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-400 mb-1">
                  Puesto / Cargo en tu Empresa
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={e => setJobTitle(e.target.value)}
                  placeholder="Ej. Chofer Turno Noche / Supervisor Depósito"
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-400 mb-1">
                  Nivel de Acceso (Rol de Sistema) *
                </label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="OPERADOR">Operador de Autoelevador (Solo Checklists + QR)</option>
                  <option value="TECNICO">Técnico Mecánico (Taller, OTs y Liberación LOTO)</option>
                  <option value="COORDINADOR">Coordinador / Seguridad (Auditoría, Actas y Flota)</option>
                  <option value="ADMIN">Administrador de Empresa (Todo + Empleados)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-bold uppercase text-slate-400 mb-1">
                    Método de Ingreso
                  </label>
                  <select
                    value="CREDENTIALS"
                    onChange={() => setAuthProvider('CREDENTIALS')}
                    className="w-full px-3 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-white font-bold"
                  >
                    <option value="CREDENTIALS">Correo y Contraseña</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-400 mb-1">
                    Clave Inicial (Asignada al Empleado)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={initialPassword}
                      onChange={e => setInitialPassword(e.target.value)}
                      className="w-full pl-8 pr-3 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-indigo-950/30 border border-indigo-800/50 text-[11px] text-indigo-200 flex items-start gap-2">
                <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                <span>
                  Este empleado heredará automáticamente la suscripción activa de <strong>{company.name}</strong> y no verá ningún botón de cobro.
                </span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {isSaving ? 'Enviando correo...' : editingUser ? 'Guardar Cambios' : 'Crear y Enviar Verificación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
