import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, AlertTriangle, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Condiciones del Servicio | ForkLift - Busago Studio',
  description: 'Términos y condiciones del servicio para la plataforma ForkLift SaaS (GMAO & Res. SRT 960/15).'
};

export default function TermsOfServicePage() {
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold">
            <Scale className="w-4 h-4" />
            <span>Condiciones Contractuales</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Condiciones del Servicio (Términos de Uso)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Plataforma: <strong className="text-slate-200">ForkLift</strong> · Busago Studio (<span className="text-indigo-400">https://forklift.busago.studio/CdS</span>)
            <br />
            Última actualización: {lastUpdated}
          </p>
        </div>

        {/* Sección 1: Aceptación */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">1</span>
            <span>Aceptación de los Términos</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Al acceder, registrarse o utilizar el software <strong>ForkLift</strong> provisto por <strong>Busago Studio</strong>, el usuario y la empresa a la que representa aceptan quedar vinculados por estas Condiciones del Servicio. Si no está de acuerdo con alguno de los términos, no deberá utilizar la plataforma.
          </p>
        </section>

        {/* Sección 2: Descripción del Servicio */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">2</span>
            <span>Naturaleza y Objeto del Servicio</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            ForkLift es una solución de software como servicio (SaaS) diseñada para la digitalización y cumplimiento técnico de autoelevadores y maquinaria industrial. Sus funcionalidades incluyen:
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>Emisión y registro digital del checklist de control preoperacional de 23 puntos (Resolución SRT 960/15 e IRAM 8412-1).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>Monitoreo de horas de trabajo (horómetro) y alertas automáticas de service preventivo periódico.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>Gestión de órdenes de trabajo (OT) correctivas y catálogo de repuestos de taller.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>Bloqueo automático de seguridad (LOTO) en caso de fallas críticas de seguridad o frenos.</span>
            </li>
          </ul>
        </section>

        {/* Sección 3: Cuentas y Responsabilidad de las Empresas */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">3</span>
            <span>Cuentas de Empresa, Administradores y Roles</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Cada cliente empresarial designa a un Administrador titular, quien tiene la potestad de crear y dar de baja usuarios operadores, técnicos y coordinadores de turno. La empresa es la única responsable de garantizar que:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-slate-300 pl-2">
            <li>Los operadores asignados cuenten con el carnet habilitante oficial de manejo de autoelevadores conforme a las leyes aplicables.</li>
            <li>Las credenciales de acceso no sean compartidas indebidamente.</li>
            <li>La veracidad de las inspecciones y lecturas de horómetro cargadas en el sistema sea controlada por el personal de seguridad e higiene de la planta.</li>
          </ul>
        </section>

        {/* Sección 4: Suscripciones y Pagos */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">4</span>
            <span>Planes de Suscripción y Facturación</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            El acceso a las funcionalidades operativas en modo producción requiere la contratación de un plan de suscripción empresarial mensual o anual. Los cobros son procesados a través de pasarelas de pago habilitadas (Mercado Pago). El incumplimiento o vencimiento de la suscripción derivará en la suspensión temporal del panel de carga de la empresa hasta su regularización.
          </p>
        </section>

        {/* Sección 5: Responsabilidad Operativa */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">5</span>
            <span>Limitación de Responsabilidad Operativa e Industrial</span>
          </h2>
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-amber-200/90 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="text-white">Aviso de Responsabilidad Industrial:</strong>
              <p>
                ForkLift es una herramienta digital de registro, auditoría y control de mantenimiento. La plataforma <strong>no reemplaza la inspección física obligatoria</strong> ni la responsabilidad in situ del operador, jefe de planta o personal matriculado de Seguridad e Higiene. Busago Studio no asume responsabilidad alguna por siniestros, fallas mecánicas, accidentes laborales o negligencia en la operación física de los vehículos.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 6: Propiedad Intelectual */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">6</span>
            <span>Propiedad Intelectual</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Todo el código fuente, diseño de interfaces, algoritmos de estimación de desgaste, logotipos, marcas y bases de conocimiento del sistema son propiedad exclusiva de <strong>Busago Studio</strong>. Los datos de la flota ingresados por cada empresa son de propiedad y custodia de dicha empresa cliente.
          </p>
        </section>

        {/* Sección 7: Jurisdicción */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-black flex items-center justify-center">7</span>
            <span>Legislación Aplicable y Jurisdicción</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Las presentes condiciones se rigen e interpretan de conformidad con las leyes de la República Argentina. Cualquier controversia será sometida a la jurisdicción de los Tribunales Ordinarios de la Ciudad Autónoma de Buenos Aires, con renuncia expresa a cualquier otro fuero o jurisdicción.
          </p>
        </section>
      </main>

      {/* Pie */}
      <footer className="border-t border-slate-800 py-6 px-4 bg-slate-900/60 text-center text-xs text-slate-500 space-y-2">
        <div className="flex items-center justify-center gap-4">
          <Link href="/tyc" className="hover:text-slate-300 transition-colors">Política de Privacidad</Link>
          <span>·</span>
          <Link href="/CdS" className="text-indigo-400 font-semibold underline underline-offset-4">Condiciones del Servicio</Link>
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
