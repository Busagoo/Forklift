'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  UserRole,
  Company,
  CompanySubscriptionPlan,
  BillingProvider,
  SAAS_PLAN_CATALOG
} from '../types/gmao';
import { DataService, PRECONFIGURED_ROLE_USERS, PRECONFIGURED_COMPANIES } from '../services/dataService';

export type AppRunMode = 'PREVIEW' | 'PRODUCTION';

const APP_MODE_STORAGE_KEY = 'gmao_app_run_mode_v1';
const PROD_SESSION_STORAGE_KEY = 'gmao_prod_auth_user_v1';
const PREVIEW_SESSION_STORAGE_KEY = 'gmao_auth_user';

export interface GoogleLoginPayload {
  email?: string;
  name?: string;
  password?: string;
  idToken?: string;
}

export interface RegisterCredentialsPayload {
  name: string;
  email: string;
  password: string;
  verificationCode?: string;
  verificationToken?: string;
}

export interface ActivateSubscriptionPayload {
  companyName: string;
  cuit: string;
  contactPhone?: string;
  address?: string;
  ownerPassword?: string;
  plan: CompanySubscriptionPlan;
  provider: BillingProvider;
  billingMode?: 'ONE_TIME' | 'AUTO_RECURRING' | 'TRIAL_7_DAYS';
  includeStaffTraining?: boolean;
}

interface AuthContextType {
  appMode: AppRunMode;
  setAppMode: (mode: AppRunMode) => void;
  currentUser: User | null;
  usersList: User[];
  currentCompany: Company;
  companiesList: Company[];
  isAuthenticated: boolean;
  hasActiveSubscription: boolean;
  loginWithGoogle: (payload?: GoogleLoginPayload) => Promise<User>;
  loginWithCredentials: (email: string, password: string) => Promise<User>;
  registerWithCredentials: (payload: RegisterCredentialsPayload) => Promise<User>;
  activateCompanySubscription: (payload: ActivateSubscriptionPayload) => Promise<{
    redirectUrl?: string;
    company?: Company;
  }>;
  verifyPendingPayment: () => Promise<boolean>;
  extendSubscription: (billingMode?: 'ONE_TIME' | 'AUTO_RECURRING' | 'TRIAL_7_DAYS') => Promise<string | undefined>;
  cancelAutoDebit: () => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (
    newPassword: string,
    currentPassword?: string
  ) => Promise<{ success: boolean; message: string }>;
  createUserByAdmin: (userData: {
    name: string;
    email: string;
    role: UserRole;
    companyId?: string;
    phone?: string;
    dni?: string;
    jobTitle?: string;
    authProvider?: 'CREDENTIALS' | 'GOOGLE';
    initialPassword: string;
    pendingVerification?: boolean;
  }) => Promise<User>;
  switchUserRoleDemo: (role: UserRole) => void;
  switchCompany: (companyId: string) => void;
  refreshUsers: () => void;
  refreshCompanies: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appMode, setAppModeState] = useState<AppRunMode>('PRODUCTION');
  const [usersList, setUsersList] = useState<User[]>(PRECONFIGURED_ROLE_USERS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [companiesList, setCompaniesList] = useState<Company[]>(PRECONFIGURED_COMPANIES);
  const [currentCompany, setCurrentCompany] = useState<Company>(PRECONFIGURED_COMPANIES[0]);

  const refreshCompanies = () => {
    const list = DataService.getCompanies();
    setCompaniesList(list);
    const active = DataService.getActiveCompany();
    setCurrentCompany(active);
  };

  const refreshUsers = () => {
    const list = DataService.getUsers('ALL');
    setUsersList(list);
  };

  const hydrateUserForMode = (mode: AppRunMode) => {
    const list = DataService.getUsers('ALL');
    const storageKey = mode === 'PREVIEW' ? PREVIEW_SESSION_STORAGE_KEY : PROD_SESSION_STORAGE_KEY;
    const saved = localStorage.getItem(storageKey);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const match = list.find(
          u => u.id === parsed.id || u.email.toLowerCase() === parsed.email?.toLowerCase()
        );
        if (match && match.active) {
          setCurrentUser(match);
          if (match.companyId) {
            DataService.setActiveCompanyId(match.companyId);
            setCurrentCompany(DataService.getActiveCompany());
          }
          return;
        }
      } catch (e) {
        console.error('Error hidratando sesión:', e);
      }
    }

    if (mode === 'PREVIEW') {
      // En modo demo: ingresar como ADMIN de una empresa de muestra aleatoria (Quilmes, Andreani o Arcor)
      const adminUsers = list.filter(u => u.role === 'ADMIN' && u.companyId);
      const chosenAdmin = adminUsers.length > 0
        ? adminUsers[Math.floor(Math.random() * adminUsers.length)]
        : (list.find(u => u.role === 'ADMIN') || PRECONFIGURED_ROLE_USERS[1]);

      setCurrentUser(chosenAdmin);
      if (chosenAdmin.companyId) {
        DataService.setActiveCompanyId(chosenAdmin.companyId);
        setCurrentCompany(DataService.getActiveCompany());
      }
    } else {
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    DataService.ensureInitialized();
    refreshCompanies();
    refreshUsers();

    // Modo Producción obligatorio (Demo / Preview deshabilitado)
    const resolvedMode: AppRunMode = 'PRODUCTION';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      localStorage.removeItem(APP_MODE_STORAGE_KEY);
      localStorage.removeItem(PREVIEW_SESSION_STORAGE_KEY);

      // Si viene de retorno de Mercado Pago (?billing=success&payment_id=... o preapproval_id=...), verificar pago real en el servidor
      const paymentId = params.get('payment_id') || params.get('collection_id');
      const preapprovalId = params.get('preapproval_id');
      if (params.get('billing') === 'success' && (paymentId || preapprovalId)) {
        const query = paymentId
          ? `payment_id=${encodeURIComponent(paymentId)}`
          : `preapproval_id=${encodeURIComponent(preapprovalId || '')}`;
        fetch(`/api/billing/verify?${query}`)
          .then(r => (r.ok ? r.json() : null))
          .then(verif => {
            if (verif?.approved) {
              const verifKey = String(verif.paymentId || verif.preapprovalId || verif.externalReference || '');
              const alreadyCredited = localStorage.getItem('forklift_last_verified_payment') === verifKey;
              const activeComp = DataService.getActiveCompany();
              if (activeComp && (!alreadyCredited || (activeComp.subscriptionStatus !== 'ACTIVE' && activeComp.subscriptionStatus !== 'TRIALING'))) {
                const isTrial = params.get('mode') === 'trial';
                const daysToAdd = isTrial ? 7 : 30;
                const baseTime =
                  (activeComp.subscriptionStatus === 'ACTIVE' || activeComp.subscriptionStatus === 'TRIALING') && activeComp.subscriptionExpiresAt
                    ? Math.max(Date.now(), new Date(activeComp.subscriptionExpiresAt).getTime())
                    : Date.now();
                const updatedComp = DataService.saveCompany({
                  ...activeComp,
                  subscriptionStatus: isTrial ? 'TRIALING' : 'ACTIVE',
                  billingProvider: 'MERCADOPAGO',
                  billingMode: verif.billingMode === 'AUTO_RECURRING' || isTrial ? 'AUTO_RECURRING' : 'ONE_TIME',
                  mpPreapprovalId: verif.preapprovalId || activeComp.mpPreapprovalId,
                  subscriptionExpiresAt: new Date(baseTime + daysToAdd * 24 * 60 * 60 * 1000)
                });
                fetch('/api/companies/sync', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ company: updatedComp })
                }).catch(() => {});
                if (verifKey) localStorage.setItem('forklift_last_verified_payment', verifKey);
                refreshCompanies();
              }
              localStorage.removeItem('forklift_pending_billing_ref');
            }
          })
          .catch(() => {});
      }
    }

    setAppModeState(resolvedMode);
    hydrateUserForMode(resolvedMode);
  }, []);

  const setAppMode = (_mode: AppRunMode) => {
    setAppModeState('PRODUCTION');
    hydrateUserForMode('PRODUCTION');
  };

  const saveSession = (user: User | null, modeOverride?: AppRunMode) => {
    const activeMode = modeOverride || appMode;
    const storageKey = activeMode === 'PREVIEW' ? PREVIEW_SESSION_STORAGE_KEY : PROD_SESSION_STORAGE_KEY;
    setCurrentUser(user);

    if (user) {
      localStorage.setItem(storageKey, JSON.stringify(user));
      if (user.companyId) {
        DataService.setActiveCompanyId(user.companyId);
        setCurrentCompany(DataService.getActiveCompany());
      }
    } else {
      localStorage.removeItem(storageKey);
    }
  };

  const switchCompany = (companyId: string) => {
    // En producción, solo SUPERADMIN puede cambiar de empresa manualmente
    if (appMode === 'PRODUCTION' && currentUser?.role !== 'SUPERADMIN') {
      return;
    }
    DataService.setActiveCompanyId(companyId);
    setCurrentCompany(DataService.getActiveCompany());
    refreshCompanies();
  };

  /**
   * Inicio de Sesión con Google OAuth 2.0
   * - Verifica contra /api/auth/google para emitir cookie HttpOnly firmada
   * - Si el correo ya pertenece a un empleado agregado por un dueño, entra directo a su empresa
   * - Si es un usuario nuevo (dueño de empresa), inicia sin empresa activa -> Paywall obligatorio
   */
  const loginWithGoogle = async (payload?: GoogleLoginPayload): Promise<User> => {
    if (appMode === 'PREVIEW' && !payload?.email && !payload?.idToken) {
      const list = DataService.getUsers('ALL');
      const previewAdmin = list.find(u => u.role === 'ADMIN') || list[0];
      saveSession(previewAdmin, 'PREVIEW');
      return previewAdmin;
    }

    const emailInput = payload?.email?.trim().toLowerCase();
    const nameInput = payload?.name?.trim();

    if (!payload?.idToken && (!emailInput || !emailInput.includes('@'))) {
      throw new Error('Ingrese su correo Gmail válido para continuar con Google.');
    }

    let verifiedEmail: string = emailInput || '';
    let data: any = null;
    try {
      // Llamar al backend para validar token y emitir cookie HttpOnly HMAC
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: payload?.idToken,
          email: emailInput,
          name: nameInput
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data?.error || 'No se pudo autenticar con Google.');
        }
        if (data.user?.email) {
          verifiedEmail = data.user.email.toLowerCase();
        }
      }
    } catch (apiErr: any) {
      if (apiErr.message && !apiErr.message.includes('JSON') && !apiErr.message.includes('fetch')) {
        throw apiErr;
      }
    }
    const list = DataService.getUsers('ALL');
    let user = list.find(u => u.email.toLowerCase() === verifiedEmail);

    if (user) {
      if (!user.active) {
        throw new Error('Tu acceso fue suspendido por el administrador de tu empresa.');
      }
      // Seguridad: si no hay token real de Google y la cuenta tiene contraseña, exigir validación
      if (
        !payload?.idToken &&
        appMode === 'PRODUCTION' &&
        user.initialPasswordAssignedByAdmin &&
        payload?.password !== user.initialPasswordAssignedByAdmin
      ) {
        throw new Error(
          'Esta cuenta ya está protegida con contraseña. Ingresá por Correo y Clave o ingresá tu contraseña.'
        );
      }
      user = {
        ...user,
        authProvider: 'GOOGLE',
        avatarUrl: data?.user?.avatarUrl || user.avatarUrl,
        lastLoginAt: new Date()
      };
      DataService.saveUser(user);
    } else {
      // Nuevo propietario registrándose por primera vez -> SIN empresa paga aún (Paywall Gate)
      user = DataService.saveUser({
        id: data?.user?.id || `usr-g-${Date.now()}`,
        companyId: undefined,
        name: data?.user?.name || nameInput || verifiedEmail.split('@')[0],
        email: verifiedEmail,
        role: 'ADMIN',
        jobTitle: 'Titular / Administrador de Empresa',
        authProvider: 'GOOGLE',
        avatarUrl: data?.user?.avatarUrl || undefined,
        initialPasswordAssignedByAdmin: payload?.password || undefined,
        mustChangePassword: false,
        passwordChangeCount: 0,
        active: true
      });
    }

    refreshUsers();
    refreshCompanies();
    saveSession(user);
    return user;
  };

  /**
   * Registro de nueva cuenta de Propietario con Correo y Contraseña elegida
   */
  const registerWithCredentials = async (payload: RegisterCredentialsPayload): Promise<User> => {
    const cleanName = payload.name.trim();
    const cleanEmail = payload.email.trim().toLowerCase();
    const password = payload.password;

    if (!cleanName || !cleanEmail.includes('@')) {
      throw new Error('Ingresá tu nombre completo y un correo electrónico válido.');
    }
    if (!password || password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres.');
    }

    const list = DataService.getUsers('ALL');
    const existingInLocal = list.find(u => u.email.toLowerCase() === cleanEmail);
    if (existingInLocal) {
      const existingCompany = existingInLocal.companyId ? DataService.getCompanies().find(c => c.id === existingInLocal.companyId) : null;
      const isCompanyActive = existingCompany?.subscriptionStatus === 'ACTIVE' || existingCompany?.subscriptionStatus === 'TRIALING';
      if (isCompanyActive) {
        throw new Error('Ya existe una cuenta con suscripción activa para ese correo. Iniciá sesión con tu clave.');
      }
    }

    let registeredUserId = `usr-${Date.now()}`;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          verificationCode: payload.verificationCode,
          verificationToken: payload.verificationToken
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok || !data.success) {
          // Si el registro ya existía de un intento de pago previo, reanudar sesión sin bloquear
          if (data?.code === 'PENDING_REGISTRATION_EXISTS') {
            return await loginWithCredentials(cleanEmail, password);
          }
          throw new Error(data?.error || 'No se pudo registrar la cuenta.');
        }
        if (data.user?.id) {
          registeredUserId = data.user.id;
        }
      }
    } catch (apiErr: any) {
      if (apiErr.message && !apiErr.message.includes('JSON') && !apiErr.message.includes('fetch')) {
        throw apiErr;
      }
      console.warn('API /api/auth/register en modo estático/offline, continuando con DataService');
    }

    const createdUser = DataService.saveUser({
      id: registeredUserId,
      companyId: undefined,
      name: cleanName,
      email: cleanEmail,
      role: 'ADMIN',
      jobTitle: 'Titular / Administrador de Empresa',
      authProvider: 'CREDENTIALS',
      initialPasswordAssignedByAdmin: password,
      mustChangePassword: false,
      passwordChangeCount: 0,
      active: true
    });

    if (typeof window !== 'undefined') {
      localStorage.removeItem('forklift_pending_billing_ref');
    }

    refreshUsers();
    refreshCompanies();
    saveSession(createdUser);
    return createdUser;
  };

  /**
   * Inicio de Sesión con Correo y Contraseña (validado por servidor + estado activo)
   */
  const loginWithCredentials = async (email: string, password: string): Promise<User> => {
    const cleanEmail = email.trim().toLowerCase();

    // Llamar al backend en la nube (Cloudflare D1) para autenticar entre dispositivos
    try {
      const apiRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password })
      });

      const contentType = apiRes.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const resData = await apiRes.json();
        if (apiRes.status === 429 || apiRes.status === 401 || apiRes.status === 403) {
          throw new Error(resData?.error || 'Credenciales inválidas.');
        }
        if (apiRes.ok && resData?.success && resData?.user) {
          if (resData.company) {
            const syncedComp = DataService.saveCompany({
              ...resData.company,
              subscriptionExpiresAt: resData.company.subscriptionExpiresAt
                ? new Date(resData.company.subscriptionExpiresAt)
                : undefined
            });
            DataService.setActiveCompanyId(syncedComp.id);
            refreshCompanies();
          }
          const syncedUser = DataService.saveUser({
            ...resData.user,
            companyId: resData.user.companyId || undefined,
            authProvider: 'CREDENTIALS',
            initialPasswordAssignedByAdmin: password,
            mustChangePassword: false,
            passwordChangeCount: 0,
            lastLoginAt: new Date()
          });
          refreshUsers();
          saveSession(syncedUser);
          return syncedUser;
        }
      }
    } catch (apiErr: any) {
      if (apiErr.message && !apiErr.message.includes('JSON') && !apiErr.message.includes('fetch')) {
        throw apiErr;
      }
    }

    const list = DataService.getUsers('ALL');
    const user = list.find(u => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      throw new Error('No existe una cuenta registrada con ese correo electrónico.');
    }

    if (!user.active) {
      throw new Error('Acceso suspendido por el administrador de tu empresa.');
    }

    const validPassword = user.initialPasswordAssignedByAdmin;
    const isDemoBypassAllowed =
      appMode === 'PREVIEW' &&
      (password === 'Admin2026!' || password === 'AdminPassword2026!' || password === 'Super2026!');

    if (password !== validPassword && !isDemoBypassAllowed) {
      throw new Error('Contraseña incorrecta. Verifique con el administrador de su empresa.');
    }

    const updated = { ...user, lastLoginAt: new Date() };
    DataService.saveUser(updated);
    refreshUsers();
    saveSession(updated);
    return updated;
  };

  /**
   * Activa suscripción de nueva empresa tras pasar por Checkout / Paywall
   */
  const activateCompanySubscription = async (
    payload: ActivateSubscriptionPayload
  ): Promise<{ redirectUrl?: string; company?: Company }> => {
    if (!currentUser) {
      throw new Error('Debes iniciar sesión primero antes de contratar un plan.');
    }

    const checkoutRes = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId: currentUser.companyId,
        companyName: payload.companyName,
        cuit: payload.cuit,
        payerEmail: currentUser.email,
        contactPhone: payload.contactPhone,
        plan: payload.plan,
        provider: payload.provider,
        billingMode: payload.billingMode || 'ONE_TIME',
        includeStaffTraining: Boolean(payload.includeStaffTraining)
      })
    });

    const cType = checkoutRes.headers.get('content-type') || '';
    if (cType.includes('application/json')) {
      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok || !checkoutData?.success) {
        throw new Error(checkoutData?.error || 'Error iniciando el pago.');
      }

      // Redirigir a la pasarela real de Mercado Pago
      if (checkoutData?.checkoutUrl) {
        const planSpec = SAAS_PLAN_CATALOG[payload.plan];
        const companyId = checkoutData?.companyId || `comp-${Date.now()}`;
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        const pendingCompany = DataService.saveCompany({
          id: companyId,
          name: payload.companyName.trim(),
          cuit: payload.cuit.trim(),
          contactEmail: currentUser.email,
          contactPhone: payload.contactPhone,
          address: payload.address,
          plan: payload.plan,
          subscriptionStatus: 'UNPAID',
          billingProvider: payload.provider,
          subscriptionExpiresAt: expiresAt,
          maxMachines: planSpec.maxMachines,
          maxUsers: planSpec.maxUsers,
          ownerUserId: currentUser.id,
          active: true
        });

        DataService.setActiveCompanyId(pendingCompany.id);
        const updatedUser: User = {
          ...currentUser,
          companyId: pendingCompany.id
        };
        DataService.saveUser(updatedUser);
        saveSession(updatedUser);
        refreshCompanies();
        refreshUsers();

        // Sincronizar empresa y vínculo de usuario inmediatamente en Supabase
        await Promise.allSettled([
          fetch('/api/companies/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ company: pendingCompany })
          }),
          fetch('/api/users/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: updatedUser, company: pendingCompany })
          })
        ]);

        if (typeof window !== 'undefined' && checkoutData?.externalReference) {
          localStorage.setItem(`forklift_pending_billing_ref_${currentUser.id}`, checkoutData.externalReference);
        }

        return { redirectUrl: checkoutData.checkoutUrl };
      }

      throw new Error('No se recibió el link de pago de Mercado Pago. Reintentá en unos segundos.');
    } else {
      throw new Error('El servidor de pagos no devolvió una respuesta válida. Reintente en unos instantes.');
    }
  };

  /**
   * Cambio de Contraseña:
   * - ADMIN (dueño que pagó) y SUPERADMIN pueden cambiarla cuando quieran sin límite.
   * - Resto del personal (Operador / Técnico / Coordinador): 1 cambio permitido.
   */
  const changePassword = async (
    newPassword: string,
    currentPassword?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) {
      throw new Error('No hay una sesión activa.');
    }

    const isAdminOwner = currentUser.role === 'ADMIN' || currentUser.role === 'SUPERADMIN';

    if (!isAdminOwner && currentUser.passwordChangeCount >= 1) {
      throw new Error(
        'Acción denegada: Ya has utilizado el único cambio de contraseña permitido por la empresa.'
      );
    }

    if (
      isAdminOwner &&
      currentUser.initialPasswordAssignedByAdmin &&
      currentPassword !== undefined &&
      currentPassword !== currentUser.initialPasswordAssignedByAdmin
    ) {
      throw new Error('La contraseña actual ingresada no es correcta.');
    }

    if (newPassword.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres.');
    }

    const apiRes = await fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    if (!apiRes.ok) {
      try {
        const errData = await apiRes.json();
        if (errData?.error && apiRes.status !== 401) {
          throw new Error(errData.error);
        }
      } catch {}
    }

    const updatedUser: User = {
      ...currentUser,
      initialPasswordAssignedByAdmin: newPassword,
      passwordChangeCount: currentUser.passwordChangeCount + 1,
      mustChangePassword: false,
      passwordChangedAt: new Date()
    };

    DataService.saveUser(updatedUser);
    refreshUsers();
    saveSession(updatedUser);

    return {
      success: true,
      message: 'Contraseña actualizada correctamente.'
    };
  };

  const createUserByAdmin = async (userData: {
    name: string;
    email: string;
    role: UserRole;
    companyId?: string;
    phone?: string;
    dni?: string;
    jobTitle?: string;
    authProvider?: 'CREDENTIALS' | 'GOOGLE';
    initialPassword: string;
    pendingVerification?: boolean;
  }): Promise<User> => {
    const targetCompanyId =
      userData.role === 'SUPERADMIN' ? undefined : userData.companyId || currentCompany.id;

    // Validar cupo del plan si está en producción
    if (targetCompanyId && currentUser?.role !== 'SUPERADMIN') {
      const companyUsers = DataService.getUsers(targetCompanyId).filter(u => u.role !== 'SUPERADMIN');
      const maxUsers = currentCompany.maxUsers ?? 60;
      if (companyUsers.length >= maxUsers) {
        throw new Error(
          `Límite alcanzado: tu plan ${currentCompany.plan} permite hasta ${maxUsers} empleados. Actualiza tu plan para sumar más personal.`
        );
      }
    }

    const saved = DataService.saveUser({
      companyId: targetCompanyId,
      name: userData.name,
      email: userData.email.trim().toLowerCase(),
      role: userData.role,
      phone: userData.phone,
      dni: userData.dni,
      jobTitle: userData.jobTitle,
      authProvider: userData.authProvider || 'CREDENTIALS',
      invitedByUserId: currentUser?.id,
      initialPasswordAssignedByAdmin: userData.initialPassword,
      active: userData.pendingVerification ? false : true
    });

    const targetComp = targetCompanyId
      ? DataService.getCompanies().find(c => c.id === targetCompanyId) || currentCompany
      : currentCompany;
    if (!userData.pendingVerification) {
      fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: saved, company: targetComp })
      }).catch(() => {});
    }

    refreshUsers();
    return saved;
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
    } catch {}
    saveSession(null);
  };

  const switchUserRoleDemo = (role: UserRole) => {
    if (appMode !== 'PREVIEW') return;
    const list = DataService.getUsers('ALL');

    if (role === 'SUPERADMIN') {
      const superUser = list.find(u => u.role === 'SUPERADMIN');
      if (superUser) {
        saveSession(superUser, 'PREVIEW');
        return;
      }
    }

    const matchCompany = list.find(u => u.role === role && u.companyId === currentCompany.id);
    if (matchCompany) {
      saveSession(matchCompany, 'PREVIEW');
      return;
    }

    const matchAny = list.find(u => u.role === role);
    if (matchAny) {
      saveSession(matchAny, 'PREVIEW');
      return;
    }

    const newRoleUser = DataService.saveUser({
      companyId: role === 'SUPERADMIN' ? undefined : currentCompany.id,
      name: `Usuario ${role}`,
      email: `${role.toLowerCase()}@${currentCompany.slug}.com`,
      role,
      initialPasswordAssignedByAdmin: 'Clave2026!'
    });
    refreshUsers();
    saveSession(newRoleUser, 'PREVIEW');
  };

  // Determinar si la empresa actual tiene suscripción activa paga
  const userBelongsToCompany = currentUser?.companyId
    ? companiesList.find(c => c.id === currentUser.companyId)
    : undefined;

  const hasActiveSubscription =
    appMode === 'PREVIEW' ||
    currentUser?.role === 'SUPERADMIN' ||
    Boolean(
      userBelongsToCompany &&
        (userBelongsToCompany.subscriptionStatus === 'ACTIVE' ||
          userBelongsToCompany.subscriptionStatus === 'TRIALING')
    );

  // Aislamiento estricto: en producción, un usuario de empresa SOLO ve su propia empresa
  const canViewAllCompanies = appMode === 'PREVIEW' || currentUser?.role === 'SUPERADMIN';
  const scopedCompaniesList = canViewAllCompanies
    ? companiesList
    : userBelongsToCompany
    ? [userBelongsToCompany]
    : [];

  const verifyPendingPayment = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !currentUser) return false;
    const savedRef = localStorage.getItem(`forklift_pending_billing_ref_${currentUser.id}`);
    if (!savedRef) return false;

    const queryParams = new URLSearchParams();
    queryParams.set('external_reference', savedRef);

    try {
      const res = await fetch(`/api/billing/verify?${queryParams.toString()}`);
      if (!res.ok) return false;
      const verif = await res.json();
      if (!verif?.approved) return false;

      const targetCompanyId = currentUser.companyId || verif.companyId;
      const existingComp = targetCompanyId
        ? DataService.getCompanies().find(c => c.id === targetCompanyId)
        : undefined;

      const planKey = (verif.plan || existingComp?.plan || 'PROFESSIONAL') as CompanySubscriptionPlan;
      const planSpec = SAAS_PLAN_CATALOG[planKey] || SAAS_PLAN_CATALOG.PROFESSIONAL;

      const activatedComp = DataService.saveCompany({
        ...(existingComp || {
          id: verif.companyId || `comp-${Date.now()}`,
          name: currentUser.name || 'Mi Empresa',
          cuit: '',
          contactEmail: currentUser.email,
          plan: planKey,
          maxMachines: planSpec.maxMachines,
          maxUsers: planSpec.maxUsers,
          ownerUserId: currentUser.id,
          active: true
        }),
        subscriptionStatus: 'ACTIVE',
        billingProvider: 'MERCADOPAGO',
        subscriptionExpiresAt: verif.subscriptionExpiresAt
          ? new Date(verif.subscriptionExpiresAt)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      });

      DataService.setActiveCompanyId(activatedComp.id);
      const updatedUserForSync =
        currentUser.companyId !== activatedComp.id
          ? { ...currentUser, companyId: activatedComp.id }
          : currentUser;

      if (currentUser.companyId !== activatedComp.id) {
        DataService.saveUser(updatedUserForSync);
        saveSession(updatedUserForSync);
      }

      fetch('/api/companies/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: activatedComp })
      }).catch(() => {});
      fetch('/api/users/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: updatedUserForSync, company: activatedComp })
      }).catch(() => {});
      localStorage.removeItem(`forklift_pending_billing_ref_${currentUser.id}`);
      localStorage.removeItem('forklift_pending_billing_ref');
      refreshCompanies();
      refreshUsers();
      return true;
    } catch {
      return false;
    }
  };

  const extendSubscription = async (
    billingMode: 'ONE_TIME' | 'AUTO_RECURRING' | 'TRIAL_7_DAYS' = 'ONE_TIME'
  ): Promise<string | undefined> => {
    if (!currentUser) throw new Error('Sesión no activa.');
    const comp = userBelongsToCompany || currentCompany;
    const res = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId: comp.id,
        companyName: comp.name,
        cuit: comp.cuit || '30-00000000-0',
        payerEmail: currentUser.email,
        plan: comp.plan || 'PROFESSIONAL',
        provider: 'MERCADOPAGO',
        billingMode
      })
    });
    const data = await res.json();
    if (!res.ok || !data?.success || !data?.checkoutUrl) {
      throw new Error(data?.error || 'No se pudo generar el link de renovación.');
    }
    if (typeof window !== 'undefined' && data.externalReference) {
      localStorage.setItem(`forklift_pending_billing_ref_${currentUser.id}`, data.externalReference);
    }
    return data.checkoutUrl;
  };

  const cancelAutoDebit = async (): Promise<void> => {
    if (!currentUser) throw new Error('Sesión no activa.');
    const comp = userBelongsToCompany || currentCompany;
    const res = await fetch('/api/billing/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preapprovalId: comp.mpPreapprovalId,
        payerEmail: currentUser.email
      })
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'No se pudo cancelar el débito automático en Mercado Pago.');
    }

    const updatedComp = DataService.saveCompany({
      ...comp,
      billingMode: 'ONE_TIME',
      mpPreapprovalId: undefined
    });
    fetch('/api/companies/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: updatedComp })
    }).catch(() => {});
    refreshCompanies();
  };

  const pendingCompanyFallback: Company = {
    id: '',
    name: 'Nueva Empresa',
    cuit: '',
    slug: 'nueva-empresa',
    contactEmail: currentUser?.email || '',
    plan: 'PROFESSIONAL',
    subscriptionStatus: 'UNPAID',
    maxMachines: 25,
    maxUsers: 60,
    active: true,
    settings: PRECONFIGURED_COMPANIES[0].settings,
    createdAt: new Date()
  };

  const resolvedCurrentCompany =
    currentUser && currentUser.role !== 'SUPERADMIN' && !currentUser.companyId
      ? pendingCompanyFallback
      : userBelongsToCompany || currentCompany;

  return (
    <AuthContext.Provider
      value={{
        appMode,
        setAppMode,
        currentUser,
        usersList,
        currentCompany: resolvedCurrentCompany,
        companiesList: scopedCompaniesList,
        isAuthenticated: !!currentUser,
        hasActiveSubscription,
        loginWithGoogle,
        loginWithCredentials,
        registerWithCredentials,
        activateCompanySubscription,
        verifyPendingPayment,
        extendSubscription,
        cancelAutoDebit,
        logout,
        changePassword,
        createUserByAdmin,
        switchUserRoleDemo,
        switchCompany,
        refreshUsers,
        refreshCompanies
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return context;
};
