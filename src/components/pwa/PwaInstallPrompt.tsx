'use client';

import React, { useState, useEffect } from 'react';
import { Download, Smartphone, Share, PlusSquare, X, Check } from 'lucide-react';

export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Detectar si ya está instalada / abierta como standalone
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsStandalone(true);
      return;
    }

    // Detectar iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIosDevice);

    // Registrar Service Worker para soporte offline
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.warn('Registro de Service Worker:', err);
      });
    }

    // Capturar evento de instalación en Android / Chrome / Edge
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  if (isStandalone || dismissed || (!isInstallable && !isIos)) return null;

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) {
      // Fallback para navegadores de escritorio o sin prompt capturado
      alert('Para agregar acceso directo: En el menú de tu navegador selecciona "Instalar aplicación" o "Agregar a la pantalla de inicio".');
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <>
      {/* Botón / Banner Flotante de Instalación */}
      <div className="fixed bottom-20 lg:bottom-4 right-3 sm:right-6 z-40 animate-in slide-in-from-bottom duration-300">
        <div className="bg-slate-900/95 backdrop-blur-xl border border-indigo-500/40 rounded-2xl p-2.5 shadow-2xl flex items-center gap-2.5 max-w-xs text-white">
          <div className="p-2 bg-indigo-600 rounded-xl flex items-center justify-center text-white flex-shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="flex-1 pr-1">
            <span className="text-[11px] font-bold block leading-tight text-white">
              Instalar en Pantalla de Inicio
            </span>
            <span className="text-[9px] text-slate-400 block mt-0.5">
              Acceso directo rápido sin abrir navegador
            </span>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-bold shadow-md shadow-indigo-600/30 flex items-center gap-1 active:scale-95"
          >
            <Download className="w-3 h-3" />
            <span>Instalar</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 text-slate-400 hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Modal Guía Específica para iPhone / iPad */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 shadow-2xl text-white relative">
            <button
              onClick={() => setShowIosGuide(false)}
              className="absolute top-4 right-4 p-1 rounded-xl text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
              <div className="p-2 bg-indigo-600 rounded-xl">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Agregar a Inicio en iPhone</h3>
                <p className="text-[10px] text-slate-400">Instrucciones Safari iOS</p>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-400 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Toca el botón <strong>Compartir</strong> <Share className="w-3.5 h-3.5 inline mx-1 text-indigo-400" /> en la barra inferior de Safari.
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-400 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Desplaza hacia abajo y selecciona <strong>"Agregar a pantalla de inicio"</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-indigo-400" />.
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-400 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Pulsa <strong>"Agregar"</strong> en la esquina superior derecha. ¡Listo! Tendrás el ícono de la app como una aplicación nativa.
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              className="mt-4 w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
