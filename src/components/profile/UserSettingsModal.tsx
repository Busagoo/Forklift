'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/gmao';
import { 
  X, 
  User as UserIcon, 
  Lock, 
  KeyRound, 
  CheckCircle2, 
  AlertTriangle, 
  UserPlus, 
  ShieldCheck, 
  Settings, 
  Phone, 
  Mail, 
  Sparkles,
  Trash2
} from 'lucide-react';
import { DataService } from '../../services/dataService';

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserSettingsModal: React.FC<UserSettingsModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, changePassword, createUserByAdmin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'SECURITY' | 'NEW_EMPLOYEE'>('SECURITY');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteToken, setDeleteToken] = useState(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem('forklift_delete_token') || '' : ''
  );
  const [deleteCodeInput, setDeleteCodeInput] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // Formulario de cambio de contraseña
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmittingPass, setIsSubmittingPass] = useState(false);

  // Formulario de creación de empleado (solo para el jefe/admin)
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpRole, setNewEmpRole] = useState<UserRole>('TECNICO');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpInitPass, setNewEmpInitPass] = useState('');
  const [empMsg, setEmpMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmittingEmp, setIsSubmittingEmp] = useState(false);

  if (!isOpen || !currentUser) return null;

  const isAdminOwner = currentUser.role === 'ADMIN' || currentUser.role === 'SUPERADMIN';
  const hasAlreadyChangedPassword = !isAdminOwner && (currentUser.passwordChangeCount ?? 0) >= 1;
  const isBossOrAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'COORDINADOR' || currentUser.role === 'SUPERADMIN';

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'Las contraseñas no coinciden.' });
      return;
    }

    try {
      setIsSubmittingPass(true);
      const res = await changePassword(
        newPassword,
        isAdminOwner && currentUser.initialPasswordAssignedByAdmin ? currentPassword : undefined
      );
      setPasswordMsg({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setIsSubmittingPass(false);
    }
  };

  const handleCreateEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmpMsg(null);

    try {
      setIsSubmittingEmp(true);
      await createUserByAdmin({
        name: newEmpName,
        email: newEmpEmail,
        role: newEmpRole,
        phone: newEmpPhone,
        initialPassword: newEmpInitPass
      });
      setEmpMsg({
        type: 'success',
        text: `¡Empleado ${newEmpName} dado de alta! La contraseña inicial entregada es "${newEmpInitPass}". Podrá cambiarla una vez.`
      });
      setNewEmpName('');
      setNewEmpEmail('');
      setNewEmpPhone('');
      setNewEmpInitPass('');
    } catch (err: any) {
      setEmpMsg({ type: 'error', text: err.message });
    } finally {
      setIsSubmittingEmp(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl text-white relative max-h-[90vh] overflow-y-auto scrollbar-none">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Encabezado del Perfil */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border-2 border-indigo-500/50 flex items-center justify-center text-indigo-300 shadow-md">
              <UserIcon className="w-6 h-6" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black tracking-tight text-white">{currentUser.name}</h2>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                {currentUser.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">{currentUser.email}</p>
          </div>
        </div>

        {/* Configuración de Seguridad / Mi Contraseña */}

        {/* ---------------------------------------------------- */}
        {/* PESTAÑA 1: CAMBIO DE CONTRASEÑA */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'SECURITY' && (
          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Lock className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Seguridad y Contraseña
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isAdminOwner ? (
                  <>
                    Como <strong className="text-indigo-300">administrador de la cuenta</strong>, podés cambiar o actualizar tu contraseña en cualquier momento.
                  </>
                ) : (
                  <>
                    Política de acceso: Cada empleado recibe una contraseña inicial provista por el administrador y tiene derecho a personalizarla <strong className="text-amber-400">una sola vez</strong>.
                  </>
                )}
              </p>
            </div>

            {hasAlreadyChangedPassword ? (
              /* ESTADO BLOQUEADO: Solo para empleados que ya usaron su cambio único */
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span className="text-xs font-bold">Contraseña personalizada activa</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ya realizaste el cambio único permitido. Si necesitás restablecerla, solicitalo al administrador de tu empresa.
                </p>
              </div>
            ) : (
              /* FORMULARIO HABILITADO */
              <form onSubmit={handleChangePasswordSubmit} className="space-y-3">
                {!isAdminOwner && (
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span>
                      Atención: Este formulario solo puede enviarse <strong>una vez</strong>. Asegúrate de recordar tu nueva contraseña.
                    </span>
                  </div>
                )}

                {passwordMsg && (
                  <div className={`p-3 rounded-2xl text-xs ${
                    passwordMsg.type === 'success'
                      ? 'bg-emerald-950/50 border border-emerald-800 text-emerald-300'
                      : 'bg-red-950/50 border border-red-800 text-red-300'
                  }`}>
                    {passwordMsg.text}
                  </div>
                )}

                {isAdminOwner && currentUser.initialPasswordAssignedByAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                      Contraseña Actual
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      placeholder="Ingresá tu contraseña actual"
                      className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                    Nueva Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                    Confirmar Nueva Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repita la nueva contraseña"
                    className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingPass}
                  className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all active:scale-[0.98]"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{isAdminOwner ? 'ACTUALIZAR CONTRASEÑA' : 'GUARDAR CONTRASEÑA DEFINITIVA'}</span>
                </button>
              </form>
            )}

            {currentUser.role !== 'SUPERADMIN' && (
              <div className="pt-4 border-t border-slate-800 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                  Zona de Peligro
                </div>

                {deleteError && (
                  <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-200">
                    {deleteError}
                  </div>
                )}

                {!deleteToken ? (
                  <button
                    type="button"
                    disabled={isDeletingAccount}
                    onClick={async () => {
                      if (!window.confirm(`Te enviaremos un código de verificación a ${currentUser.email} para confirmar la eliminación definitiva de tu cuenta. ¿Continuar?`)) {
                        return;
                      }
                      setDeleteError('');
                      setIsDeletingAccount(true);
                      try {
                        const res = await fetch('/api/users/manage', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'SEND_DELETE_CODE',
                            userId: currentUser.id,
                            email: currentUser.email
                          })
                        });
                        const data: any = await res.json();
                        if (!res.ok || !data?.success || !data?.deleteToken) {
                          setDeleteError(data?.error || 'No se pudo enviar el código de verificación.');
                        } else {
                          setDeleteToken(data.deleteToken);
                          if (typeof window !== 'undefined') {
                            sessionStorage.setItem('forklift_delete_token', data.deleteToken);
                          }
                        }
                      } catch {
                        setDeleteError('Error de red enviando el código.');
                      } finally {
                        setIsDeletingAccount(false);
                      }
                    }}
                    className="w-full py-3 rounded-2xl bg-red-950/60 hover:bg-red-900/70 border border-red-800 text-red-200 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isDeletingAccount ? 'Enviando código al mail...' : 'Borrar mi cuenta definitivamente'}</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-2xl bg-red-950/40 border border-red-800/80 space-y-2.5">
                    <p className="text-[11px] text-red-200">
                      Ingresá el código de 6 dígitos que enviamos a <strong>{currentUser.email}</strong>:
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={deleteCodeInput}
                      onChange={e => setDeleteCodeInput(e.target.value)}
                      placeholder="123456"
                      className="w-full text-center tracking-[0.4em] font-mono font-bold text-sm p-2.5 rounded-xl bg-slate-950 border border-red-800 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteToken('');
                          setDeleteCodeInput('');
                          setDeleteError('');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingAccount || deleteCodeInput.trim().length < 6}
                        onClick={async () => {
                          setDeleteError('');
                          setIsDeletingAccount(true);
                          try {
                            const res = await fetch('/api/users/manage', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'DELETE_OWN_ACCOUNT',
                                userId: currentUser.id,
                                email: currentUser.email,
                                code: deleteCodeInput.trim(),
                                deleteToken:
                                  deleteToken ||
                                  (typeof window !== 'undefined'
                                    ? sessionStorage.getItem('forklift_delete_token') || ''
                                    : '')
                              })
                            });
                            const data: any = await res.json();
                            if (!res.ok || !data?.success) {
                              setDeleteError(data?.error || 'Código incorrecto.');
                              setIsDeletingAccount(false);
                              return;
                            }
                            if (typeof window !== 'undefined') {
                              sessionStorage.removeItem('forklift_delete_token');
                            }
                            DataService.deleteUser(currentUser.id);
                            onClose();
                            await logout();
                          } catch {
                            setDeleteError('Error de red eliminando la cuenta.');
                            setIsDeletingAccount(false);
                          }
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black disabled:opacity-50"
                      >
                        {isDeletingAccount ? 'Borrando...' : 'Confirmar Baja'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* PESTAÑA 2: ALTA DE EMPLEADOS POR EL JEFE */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'NEW_EMPLOYEE' && isBossOrAdmin && (
          <form onSubmit={handleCreateEmployeeSubmit} className="mt-5 space-y-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <UserPlus className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Registrar Empleado y Asignar Clave Inicial
                </h3>
              </div>
              <p className="text-[11px] text-slate-400">
                El jefe define la contraseña de inicio. El operario podrá cambiarla una vez al ingresar.
              </p>
            </div>

            {empMsg && (
              <div className={`p-3 rounded-2xl text-xs ${
                empMsg.type === 'success'
                  ? 'bg-emerald-950/50 border border-emerald-800 text-emerald-300'
                  : 'bg-red-950/50 border border-red-800 text-red-300'
              }`}>
                {empMsg.text}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                Nombre Completo del Empleado
              </label>
              <input
                type="text"
                required
                value={newEmpName}
                onChange={e => setNewEmpName(e.target.value)}
                placeholder="Ej. Lucas Daniel Peralta"
                className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  required
                  value={newEmpEmail}
                  onChange={e => setNewEmpEmail(e.target.value)}
                  placeholder="lucas@empresa.com"
                  className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Rol Asignado
                </label>
                <select
                  value={newEmpRole}
                  onChange={e => setNewEmpRole(e.target.value as UserRole)}
                  className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="TECNICO">Técnico / Operador</option>
                  <option value="COORDINADOR">Coordinador de Taller</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                Contraseña Inicial Asignada por el Jefe
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={newEmpInitPass}
                onChange={e => setNewEmpInitPass(e.target.value)}
                placeholder="Ej. Operador2026!"
                className="w-full text-xs p-3 rounded-2xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingEmp}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all active:scale-[0.98]"
            >
              <UserPlus className="w-4 h-4" />
              <span>DAR DE ALTA Y GENERAR CLAVE</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
