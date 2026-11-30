'use client';

// ==============================================================================
// PANTALLA DE ACCESO MOBILE-FIRST (PRODUCTION AUTH GATE)
// Exige autenticación verificada antes de acceder al Paywall o a la App.
// Soporta Google OAuth 2.0 y Correo + Contraseña corporativa.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Truck,
  ShieldCheck,
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Eye,
  ArrowRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

declare global {
  interface Window {
    google?: any;
  }
}

export const MobileLoginGateScreen: React.FC = () => {
  const { loginWithGoogle, loginWithCredentials, registerWithCredentials } = useAuth();
  const [authTab, setAuthTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Verificación de invitación de empleado en 2 pasos (?verify_employee=...)
  const [inviteToken, setInviteToken] = useState('');
  const [inviteInfo, setInviteInfo] = useState<{ email: string; name: string; companyName: string } | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('verify_employee');
    if (!token) return;

    setInviteToken(token);
    fetch(`/api/users/activate-invite?token=${encodeURIComponent(token)}`)
      .then(res => res.json())
      .then((data: any) => {
        if (data?.success) {
          setInviteInfo({
            email: data.email,
            name: data.name,
            companyName: data.companyName
          });
        } else {
          setErrorMsg(data?.error || 'El enlace de verificación es inválido o expiró.');
          setInviteToken('');
        }
      })
      .catch(() => {
        setErrorMsg('No se pudo validar el enlace de verificación.');
        setInviteToken('');
      });
  }, []);

  const handleActivateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    try {
      setIsLoading(true);
      const res = await fetch('/api/users/activate-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: inviteToken,
          email: inviteEmail.trim().toLowerCase(),
          password: invitePassword
        })
      });
      const data: any = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'Los datos ingresados no coinciden con la invitación.');
        return;
      }

      if (typeof window !== 'undefined') {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      }

      const activatedEmail = inviteEmail.trim().toLowerCase();
      const activatedPass = invitePassword;
      setInviteToken('');
      setInviteInfo(null);
      setCredEmail(activatedEmail);
      setCredPassword('');
      setAuthTab('LOGIN');

      try {
        await loginWithCredentials(activatedEmail, activatedPass);
      } catch {
        setSuccessMsg('🎉 ¡Usuario verificado y registrado con éxito! Ya podés iniciar sesión.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error activando la cuenta.');
    } finally {
      setIsLoading(false);
    }
  };

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const hidePreviewLink = process.env.NEXT_PUBLIC_HIDE_PREVIEW_LINK === 'true';

  // Cargar Google Identity Services SDK si NEXT_PUBLIC_GOOGLE_CLIENT_ID está configurado
  useEffect(() => {
    if (!googleClientId || typeof window === 'undefined') return;

    const scriptId = 'google-gsi-client';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.accounts?.id) {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async (response: { credential: string }) => {
              try {
                setIsLoading(true);
                setErrorMsg('');
                await loginWithGoogle({ idToken: response.credential });
              } catch (err: any) {
                setErrorMsg(err?.message || 'Error validando token de Google.');
              } finally {
                setIsLoading(false);
              }
            }
          });
          const btnTarget = document.getElementById('google-signin-button');
          if (btnTarget) {
            window.google.accounts.id.renderButton(btnTarget, {
              theme: 'outline',
              size: 'large',
              width: '100%',
              text: 'continue_with',
              locale: 'es'
            });
          }
        }
      };
      document.head.appendChild(script);
    }
  }, [googleClientId, loginWithGoogle]);

  const handleSendCode = async () => {
    setErrorMsg('');
    if (!regName.trim() || !regEmail.trim().includes('@')) {
      setErrorMsg('Completá tu nombre y un correo electrónico válido.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Elegí una contraseña de al menos 6 caracteres.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail.trim(), name: regName.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'No se pudo enviar el código de verificación.');
      }
      setVerificationToken(data.verificationToken);
      setCodeSent(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error enviando el código al correo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!codeSent) {
      await handleSendCode();
      return;
    }

    if (verificationCode.trim().length !== 6) {
      setErrorMsg('Ingresá el código de 6 dígitos que enviamos a tu correo.');
      return;
    }

    try {
      setIsLoading(true);
      await registerWithCredentials({
        name: regName,
        email: regEmail,
        password: regPassword,
        verificationCode: verificationCode.trim(),
        verificationToken
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo crear la cuenta.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      setIsLoading(true);
      await loginWithCredentials(credEmail, credPassword);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Credenciales incorrectas.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col justify-between px-4 py-6 sm:py-10">
      <div className="max-w-md w-full mx-auto space-y-5 my-auto">
        {/* Marca / Cabecera Mobile */}
        <div className="text-center space-y-3">
          <div className="w-32 h-32 sm:w-36 sm:h-36 mx-auto flex items-center justify-center relative">
            <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-2xl pointer-events-none"></div>
            <div className="w-full h-full rounded-full bg-white border-2 border-amber-500/50 p-0 flex items-center justify-center shadow-2xl shadow-amber-500/25 relative z-10 overflow-hidden">
              <img src="/logo.png" alt="ForkLift Logo" className="w-full h-full object-cover" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            ForkLift
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm mx-auto">
            Control de flota, checklists operativos Res. SRT 960/15 y mantenimiento preventivo.
          </p>
        </div>

        {/* Tarjeta Principal de Login y Registro */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
          {/* Selector de Método */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab('LOGIN');
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-xl transition-all ${
                authTab === 'LOGIN'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('REGISTER');
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-xl transition-all ${
                authTab === 'REGISTER'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-700 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {inviteToken && inviteInfo ? (
            <form onSubmit={handleActivateInvite} className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-700/60 text-xs text-emerald-200 space-y-1">
                <div className="flex items-center gap-2 font-black text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Paso 1 completado: Usuario Verificado</span>
                </div>
                <p className="text-[11px] text-emerald-100/90">
                  Hola <strong>{inviteInfo.name}</strong> ({inviteInfo.companyName}). Para completar el{' '}
                  <strong>Paso 2</strong> y registrar tu cuenta, ingresá tu correo y la contraseña que te entregó el administrador.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="tu.correo@empresa.com"
                    className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Contraseña Asignada por el Administrador
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    required
                    value={invitePassword}
                    onChange={e => setInvitePassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isLoading ? 'Verificando credenciales...' : 'Activar y Registrar Cuenta'}</span>
              </button>
            </form>
          ) : authTab === 'LOGIN' ? (
            <div className="space-y-4">
              <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      value={credEmail}
                      onChange={e => setCredEmail(e.target.value)}
                      placeholder="tu.nombre@empresa.com"
                      className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      value={credPassword}
                      onChange={e => setCredPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all active:scale-[0.98]"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isLoading ? 'Verificando sesión...' : 'Ingresar a mi Empresa'}</span>
                </button>
              </form>

              {googleClientId && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div id="google-signin-button" className="w-full flex justify-center" />
                  <p className="text-[11px] text-center text-slate-400">
                    Autenticación verificada con Google.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="p-3 rounded-2xl bg-indigo-950/30 border border-indigo-800/40 text-[11px] text-indigo-200 space-y-1">
                <span className="font-bold text-indigo-300 block">
                  Registro de Nueva Empresa
                </span>
                <span>
                  Elegí tu correo y contraseña personal. Luego activás el plan de tu empresa.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Nombre y Apellido *
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  placeholder="Ej. Martín Gómez"
                  className="w-full text-sm px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Correo Electrónico (Gmail o Corporativo) *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    placeholder="tu.nombre@gmail.com"
                    className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Contraseña *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Confirmar Clave *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                      placeholder="Repetí la clave"
                      className="w-full text-sm pl-10 pr-3 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {codeSent && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-black uppercase text-amber-300">
                      Código de Verificación (6 dígitos) *
                    </label>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleSendCode}
                      className="text-[11px] font-bold text-sky-400 hover:text-sky-300 underline"
                    >
                      Reenviar código
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Te enviamos un código desde <strong>NoResponder@busago.studio</strong> a <strong>{regEmail}</strong>.
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verificationCode}
                    onChange={e => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ej. 482910"
                    className="w-full text-center tracking-[0.4em] font-mono text-lg font-black px-3.5 py-3 rounded-xl bg-slate-950 border border-amber-500/50 text-amber-300 placeholder-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98]"
              >
                <ArrowRight className="w-4 h-4" />
                <span>
                  {isLoading
                    ? codeSent
                      ? 'Verificando y creando cuenta...'
                      : 'Enviando código al correo...'
                    : codeSent
                    ? 'Verificar Código y Crear Cuenta'
                    : 'Enviar Código de Verificación al Mail'}
                </span>
              </button>

              {googleClientId && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div id="google-signin-button" className="w-full flex justify-center" />
                </div>
              )}
            </form>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[10px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Pago requerido por empresa</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Empleados entran sin pagar</span>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center space-y-2 pt-4">
        <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500">
          <a href="/tyc" target="_blank" rel="noopener noreferrer" className="hover:text-amber-400 transition-colors underline decoration-slate-700 underline-offset-4">
            Política de Privacidad
          </a>
          <span>·</span>
          <a href="/CdS" target="_blank" rel="noopener noreferrer" className="hover:text-amber-400 transition-colors underline decoration-slate-700 underline-offset-4">
            Condiciones del Servicio
          </a>
        </div>
        <p className="text-[10px] text-slate-600">
          ForkLift por Busago Studio · Seguridad industrial y gestión de flota
        </p>
      </div>
    </div>
  );
};
