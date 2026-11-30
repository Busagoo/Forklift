import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft, Lock, Database, Mail, CheckCircle, EyeOff } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Política de Privacidad | ForkLift - Busago Studio',
  description: 'Política de privacidad y tratamiento de datos para el software ForkLift (SaaS de Gestión de Autoelevadores y Checklists Operativos Res. SRT 960/15).'
};

export default function PrivacyPolicyPage() {
  const lastUpdated = '25 de Noviembre de 2026';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Encabezado */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-900 border border-amber-500/40 p-1 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/15 overflow-hidden">
              <img src="/logo.png" alt="ForkLift Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-base font-black text-white tracking-tight">ForkLift</span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">por Busago Studio</span>
            </div>
          </div>

          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la App</span>
          </Link>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12 space-y-8 flex-1">
        <div className="border-b border-slate-800 pb-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>Documento Legal Oficial</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Política de Privacidad y Protección de Datos
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Aplicación: <strong className="text-slate-200">ForkLift</strong> (operada por Busago Studio · <span className="text-indigo-400">https://forklift.busago.studio</span>)
            <br />
            Última actualización: {lastUpdated}
          </p>
        </div>

        {/* Sección 1: Introducción y Ámbito */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">1</span>
            <span>Identidad del Responsable y Alcance</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Esta Política de Privacidad rige el tratamiento de la información recabada por la plataforma <strong>ForkLift</strong> (en adelante, la "Aplicación" o el "Servicio"), desarrollada y operada por <strong>Busago Studio</strong>. La plataforma está orientada a empresas, contratistas e inspectores técnicos para la gestión operativa de autoelevadores, checklists preoperacionales bajo normativa de seguridad e higiene laboral (Resolución SRT 960/15 de la República Argentina y estándares IRAM) y control de mantenimiento GMAO.
          </p>
        </section>

        {/* Sección 2: Datos de Google OAuth */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">2</span>
            <span>Uso de Datos de Autenticación de Google (Google User Data)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Cuando un usuario decide registrarse o iniciar sesión mediante <strong>Google OAuth 2.0</strong>, ForkLift solicita acceso exclusivamente a los siguientes datos de perfil básico proporcionados por Google:
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Dirección de correo electrónico (Email):</strong> Para identificar unívocamente la cuenta del usuario y asociarla a la empresa correspondiente.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Nombre y Apellido:</strong> Para personalizar la interfaz y asentar la autoría en la firma digital de los checklists de inspección.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Foto de perfil pública (opcional):</strong> Exclusivamente como avatar identificatorio en la sesión activa del usuario.</span>
            </li>
          </ul>

          <div className="mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-amber-200/90 space-y-1">
            <strong>Declaración de no compartición ni venta:</strong>
            <p>
              ForkLift y Busago Studio <strong>NO comercializan, venden, alquilan ni ceden</strong> los datos de Google de los usuarios a anunciantes, intermediarios o terceros. Tampoco se emplean para entrenar modelos de Inteligencia Artificial generales ni para perfilado comercial ajeno al funcionamiento del servicio.
            </p>
          </div>
        </section>

        {/* Sección 3: Datos de Flota y Operación */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">3</span>
            <span>Datos Técnicos y Operativos Recopilados</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Para la correcta prestación de la plataforma, cada empresa administra:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-slate-300 pl-2">
            <li>Identificación de equipos (código interno, marca, modelo, número de serie, tipo de combustible y capacidad de carga).</li>
            <li>Registros de horómetro y lecturas periódicas de uso.</li>
            <li>Checklists preoperacionales de 23 puntos completados por operadores y técnicos.</li>
            <li>Órdenes de trabajo, estados de mantenimiento correctivo/preventivo y firma digital del operador/supervisor.</li>
          </ul>
        </section>

        {/* Sección 4: Ciberseguridad y Almacenamiento */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">4</span>
            <span>Seguridad y Cifrado</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Implementamos rigurosas medidas de seguridad técnica y organizativa para salvaguardar la integridad y confidencialidad de la información:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
              <Lock className="w-5 h-5 text-indigo-400" />
              <div className="font-bold text-white text-xs sm:text-sm">Tránsito Cifrado (TLS/HTTPS)</div>
              <p className="text-[11px] text-slate-400">Toda comunicación entre el navegador y la nube viaja cifrada con TLS 1.3 de grado bancario.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
              <Database className="w-5 h-5 text-indigo-400" />
              <div className="font-bold text-white text-xs sm:text-sm">Aislamiento Multitenant</div>
              <p className="text-[11px] text-slate-400">Cada empresa accede única y exclusivamente a sus propios vehículos, plantas y operarios.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
              <EyeOff className="w-5 h-5 text-indigo-400" />
              <div className="font-bold text-white text-xs sm:text-sm">Cookies HttpOnly Firmadas</div>
              <p className="text-[11px] text-slate-400">Tokens de sesión protegidos contra ataques XSS y firmados criptográficamente mediante HMAC-SHA256.</p>
            </div>
          </div>
        </section>

        {/* Sección 5: Derechos de los Usuarios y Eliminación */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">5</span>
            <span>Derechos de Acceso, Rectificación y Supresión de Datos</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            De conformidad con la Ley 25.326 de Protección de Datos Personales de la República Argentina y las directrices globales de privacidad, cualquier titular de datos puede solicitar la consulta, modificación o <strong>eliminación total y permanente</strong> de su cuenta y sus registros asociados enviando una solicitud a nuestro canal de soporte técnico.
          </p>
        </section>

        {/* Sección 6: Contacto */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-2">
          <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
            <Mail className="w-4 h-4 text-indigo-400" />
            <span>Contacto y Soporte de Privacidad</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Para cualquier inquietud relacionada con el tratamiento de datos o el ejercicio de derechos:
          </p>
          <div className="text-xs text-indigo-300 font-mono pt-1">
            Email: <a href="mailto:frendo.ytza242@gmail.com" className="underline hover:text-indigo-200">frendo.ytza242@gmail.com</a>
            <br />
            Organización: Busago Studio · Buenos Aires, Argentina
          </div>
        </section>
      </main>

      {/* Pie */}
      <footer className="border-t border-slate-800 py-6 px-4 bg-slate-900/60 text-center text-xs text-slate-500 space-y-2">
        <div className="flex items-center justify-center gap-4">
          <Link href="/tyc" className="text-amber-400 font-semibold underline underline-offset-4">Política de Privacidad</Link>
          <span>·</span>
          <Link href="/CdS" className="hover:text-slate-300 transition-colors">Condiciones del Servicio</Link>
          <span>·</span>
          <Link href="/" className="hover:text-slate-300 transition-colors">Ingresar al Sistema</Link>
        </div>
        <p className="text-[11px] text-slate-600">
          © {new Date().getFullYear()} ForkLift by Busago Studio. Todos los derechos reservados.
        </p>
      </footer>
    </div>
  );
}
