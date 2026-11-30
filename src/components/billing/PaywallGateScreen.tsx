'use client';

// ==============================================================================
// PAYWALL GATE SCREEN (SUSCRIPCIÓN OBLIGATORIA ANTES DE INGRESAR A LA APP)
// Bloquea el acceso principal a usuarios nuevos o empresas impagas hasta
// completar el alta de empresa y pago vía Mercado Pago o Stripe.
// ==============================================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BillingProvider,
  CompanySubscriptionPlan,
  SAAS_PLAN_CATALOG
} from '../../types/gmao';
import { STAFF_TRAINING_ADDON_ARS } from '../../types/company';
import {
  Lock,
  Check,
  CreditCard,
  Building2,
  ShieldCheck,
  LogOut,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  RefreshCw
} from 'lucide-react';

export const PaywallGateScreen: React.FC = () => {
  const { currentUser, activateCompanySubscription, verifyPendingPayment, logout } = useAuth();

  const needsPasswordSetup = !currentUser?.initialPasswordAssignedByAdmin;

  const [companyName, setCompanyName] = useState('');
  const [cuit, setCuit] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [confirmOwnerPassword, setConfirmOwnerPassword] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<CompanySubscriptionPlan>('PROFESSIONAL');
  const [selectedProvider, setSelectedProvider] = useState<BillingProvider>('MERCADOPAGO');
  const [billingMode, setBillingMode] = useState<'ONE_TIME' | 'AUTO_RECURRING' | 'TRIAL_7_DAYS'>('ONE_TIME');
  const [includeStaffTraining, setIncludeStaffTraining] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    // Detectar retorno de pasarela si hubo cancelación o fallo
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const billingStatus = params.get('billing');
      if (billingStatus === 'failure') {
        setErrorMsg('El pago no pudo completarse en Mercado Pago o fue rechazado. Podés volver a intentar pagar con cualquier tarjeta, cuenta de Mercado Pago o débito sin problemas.');
      } else if (billingStatus === 'canceled') {
        setErrorMsg('Cancelaste el proceso de pago. Tus datos quedaron guardados para cuando desees reintentarlo.');
      }
    }

    // Verificar automáticamente solo si ESTE usuario inició un checkout pendiente
    const pendingKey = currentUser?.id ? `forklift_pending_billing_ref_${currentUser.id}` : '';
    const hasPendingForUser = typeof window !== 'undefined' && pendingKey && Boolean(localStorage.getItem(pendingKey));
    if (hasPendingForUser) {
      verifyPendingPayment();
    }
    const interval = setInterval(() => {
      if (typeof window !== 'undefined' && pendingKey && localStorage.getItem(pendingKey)) {
        verifyPendingPayment();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [currentUser?.id]);

  const handleCancelRegistration = async () => {
    if (!window.confirm('¿Deseas cancelar este intento de registro y liberar este correo electrónico?')) {
      return;
    }
    setIsCancelling(true);
    try {
      await fetch('/api/auth/register', { method: 'DELETE' });
      localStorage.removeItem('forklift_pending_billing_ref');
      if (currentUser?.id) {
        localStorage.removeItem(`forklift_pending_billing_ref_${currentUser.id}`);
      }
      await logout();
    } catch {
      await logout();
    } finally {
      setIsCancelling(false);
    }
  };

  const handleManualVerify = async () => {
    setErrorMsg('');
    setIsVerifying(true);
    try {
      const ok = await verifyPendingPayment();
      if (!ok) {
        setErrorMsg('Aún no figura un pago aprobado en Mercado Pago para tu cuenta. Si acabás de pagar, aguardá unos segundos y volvé a tocar Verificar.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const activePlanSpec = SAAS_PLAN_CATALOG[selectedPlan];
  const totalCheckoutArs =
    activePlanSpec.priceArsMonthly + (includeStaffTraining ? STAFF_TRAINING_ADDON_ARS : 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!companyName.trim() || !cuit.trim()) {
      setErrorMsg('Completá la Razón Social y el CUIT de tu empresa.');
      return;
    }

    if (needsPasswordSetup || ownerPassword.length > 0) {
      if (ownerPassword.length < 6) {
        setErrorMsg('Elegí una contraseña de al menos 6 caracteres para tu cuenta de administrador.');
        return;
      }
      if (ownerPassword !== confirmOwnerPassword) {
        setErrorMsg('Las contraseñas ingresadas no coinciden.');
        return;
      }
    }

    try {
      setIsProcessing(true);
      const result = await activateCompanySubscription({
        companyName,
        cuit,
        contactPhone,
        ownerPassword: ownerPassword || undefined,
        plan: selectedPlan,
        provider: selectedProvider,
        billingMode,
        includeStaffTraining
      });

      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo procesar el pago.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 pb-12">
      {/* Barra superior minimalista con cuenta autenticada */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-xl border-b border-slate-800 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-amber-500/50 p-0 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/15 overflow-hidden">
              <img src="/logo.png" alt="ForkLift Logo" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">
                ForkLift · Activación de Cuenta
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Conectado como: <span className="text-indigo-300 font-semibold">{currentUser?.email}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 flex-shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        {/* Banner explicativo */}
        <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 space-y-2 shadow-xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Paso Final para Desbloquear la App</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            Activa la licencia de tu empresa y administrá tu equipo al instante
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Una vez confirmada la suscripción, se habilita toda la plataforma móvil: checklists QR de 23 puntos, alertas preventivas, bloqueos de seguridad y <strong>panel propio para dar de alta a tus empleados y asignar sus puestos</strong>.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-950/60 border border-red-800 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCheckout} className="space-y-6">
          {/* PASO 1: DATOS DE LA EMPRESA */}
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">
                1
              </span>
              <h2 className="text-sm font-black text-white uppercase tracking-wide flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                <span>Datos de tu Empresa</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Razón Social o Nombre de Fantasía *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  placeholder="Ej. Logística del Sur S.R.L."
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  CUIT / Identificación Fiscal *
                </label>
                <input
                  type="text"
                  required
                  value={cuit}
                  onChange={e => setCuit(e.target.value)}
                  placeholder="30-71234567-9"
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white font-mono placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  WhatsApp / Teléfono de Planta
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={e => setContactPhone(e.target.value)}
                  placeholder="+54 9 11 5555-1234"
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {needsPasswordSetup && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Creá tu Contraseña de Acceso *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={ownerPassword}
                      onChange={e => setOwnerPassword(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Confirmar Contraseña *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmOwnerPassword}
                      onChange={e => setConfirmOwnerPassword(e.target.value)}
                      placeholder="Repetí tu contraseña"
                      className="w-full px-3.5 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* PASO 2: PLANES */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">
                2
              </span>
              <h2 className="text-sm font-black text-white uppercase tracking-wide">
                Elegí el Plan según tu Flota
              </h2>
            </div>

            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-indigo-950/60 to-emerald-500/15 border border-amber-500/40 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <span className="font-black text-amber-300 uppercase tracking-wide">
                  Promoción Precio Fundador · Tarifa Fija Para Siempre:
                </span>{' '}
                <span className="text-slate-200">
                  Por ser de las primeras empresas en confiar en ForkLift, congelás este valor mensual de por vida antes de la próxima actualización de precios.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {(Object.values(SAAS_PLAN_CATALOG)).map(plan => {
                const isSelected = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`text-left rounded-3xl p-4 sm:p-5 border transition-all flex flex-col justify-between space-y-4 ${
                      isSelected
                        ? 'bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-600/20'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-indigo-300">
                          {plan.id}
                        </span>
                        {plan.highlighted && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500 text-slate-950 uppercase">
                            Recomendado
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-white leading-tight">
                        {plan.name}
                      </h3>

                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[9px] font-black uppercase text-amber-300">
                            Precio Fundador Fijo
                          </span>
                          {plan.regularPriceArsMonthly && (
                            <span className="text-[11px] text-slate-500 line-through">
                              ${plan.regularPriceArsMonthly.toLocaleString('es-AR')}
                            </span>
                          )}
                        </div>
                        <div className="text-2xl font-black text-white">
                          ${plan.priceArsMonthly.toLocaleString('es-AR')} ARS
                          <span className="text-[11px] font-normal text-slate-400"> /mes</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{plan.tagline}</p>
                      </div>

                      <ul className="space-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-300">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={`w-full py-2 rounded-xl text-center text-xs font-black ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {isSelected ? '✓ Plan Seleccionado' : 'Elegir Plan'}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PASO 3: PASARELA DE PAGO */}
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">
                3
              </span>
              <h2 className="text-sm font-black text-white uppercase tracking-wide flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>Medio de Pago Habilitado</span>
              </h2>
            </div>

            <div className="p-4 rounded-2xl border bg-sky-950/40 border-sky-500/60 text-white flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-sky-300">Mercado Pago</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-sky-500 text-slate-950 uppercase">
                    Oficial
                  </span>
                </div>
                <div className="text-xs text-slate-300">
                  Pesos Argentinos (ARS) · Tarjetas de crédito y débito, dinero en cuenta Mercado Pago o transferencia bancaria instantánea.
                </div>
              </div>
              <CheckCircle2 className="w-6 h-6 text-sky-400 flex-shrink-0" />
            </div>

            {/* Modalidad de Renovación */}
            {/* Adicional opcional: Capacitación Presencial de Personal */}
            <label
              className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                includeStaffTraining
                  ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={includeStaffTraining}
                onChange={e => {
                  const checked = e.target.checked;
                  setIncludeStaffTraining(checked);
                  if (checked) setBillingMode('ONE_TIME');
                }}
                className="mt-1 w-4 h-4 rounded border-slate-600 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-black text-white">
                    ¿Querés solicitar una capacitación presencial de personal?
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    + ${STAFF_TRAINING_ADDON_ARS.toLocaleString('es-AR')} ARS (única vez)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Incluye visita presencial en tu planta para capacitar a operadores, técnicos y supervisores en el uso correcto y óptimo de la aplicación.
                </p>
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan('PROFESSIONAL');
                  setIncludeStaffTraining(false);
                  setBillingMode('TRIAL_7_DAYS');
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  billingMode === 'TRIAL_7_DAYS'
                    ? 'bg-amber-500/15 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-black flex items-center justify-between gap-1">
                  <span className="text-amber-300">7 Días Gratis (Plan Pro)</span>
                  {billingMode === 'TRIAL_7_DAYS' && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Hoy $0. Requiere <strong>Tarjeta de Crédito/Débito</strong> (MP no admite dinero en cuenta para prueba).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setBillingMode('ONE_TIME')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  billingMode === 'ONE_TIME'
                    ? 'bg-emerald-500/15 border-emerald-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-black flex items-center justify-between">
                  <span>Pago Único (30 días)</span>
                  {billingMode === 'ONE_TIME' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Acepta <strong>Dinero en cuenta MP</strong>, débito, crédito y efectivo. Sin débito automático.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIncludeStaffTraining(false);
                  setBillingMode('AUTO_RECURRING');
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  billingMode === 'AUTO_RECURRING'
                    ? 'bg-indigo-500/15 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-black flex items-center justify-between">
                  <span>Débito Automático Mensual</span>
                  {billingMode === 'AUTO_RECURRING' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Cobro mensual automático vía Mercado Pago. Cancelable en cualquier momento.
                </p>
              </button>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 transition-all active:scale-[0.98]"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>
                {isProcessing
                  ? 'Procesando verificación...'
                  : billingMode === 'TRIAL_7_DAYS'
                  ? `Comenzar 7 Días Gratis (luego $${activePlanSpec.priceArsMonthly.toLocaleString('es-AR')} ARS/mes)`
                  : includeStaffTraining
                  ? `Pagar $${totalCheckoutArs.toLocaleString('es-AR')} ARS (Plan + Capacitación) y Desbloquear`
                  : `Pagar $${totalCheckoutArs.toLocaleString('es-AR')} ARS y Desbloquear App`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleManualVerify}
              disabled={isVerifying}
              className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isVerifying ? 'animate-spin' : ''}`} />
              <span>
                {isVerifying
                  ? 'Consultando Mercado Pago...'
                  : '¿Ya pagaste con otro celular o QR? Verificar acreditación'}
              </span>
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleCancelRegistration}
                disabled={isCancelling}
                className="text-[11px] text-slate-400 hover:text-red-400 transition-colors underline decoration-slate-700 hover:decoration-red-400 cursor-pointer"
              >
                {isCancelling ? 'Cancelando registro...' : '¿Te equivocaste de correo o querés usar otra cuenta? Cancelar este registro y empezar de nuevo'}
              </button>
            </div>

            <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-slate-500" />
              <span>
                Incluye app móvil para tus operadores + alta ilimitada de puestos dentro de tu plan.
              </span>
            </p>
          </section>
        </form>

        <footer className="text-center space-y-2 pt-6">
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
            ForkLift por Busago Studio · Pagos procesados de forma segura vía Mercado Pago
          </p>
        </footer>
      </main>
    </div>
  );
};
