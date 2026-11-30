'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Machine } from '../../types/gmao';
import { 
  QrCode, 
  Camera, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Truck, 
  Search, 
  Zap, 
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface ForkliftQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  machines: Machine[];
  onSelectMachine: (machine: Machine) => void;
}

export function ForkliftQrScannerModal({
  isOpen,
  onClose,
  machines,
  onSelectMachine
}: ForkliftQrScannerModalProps) {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [scannedSuccess, setScannedSuccess] = useState<Machine | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setScannedSuccess(null);
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCameraPermission(false);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setHasCameraPermission(true);
    } catch (err) {
      console.warn('Acceso a cámara no disponible o denegado:', err);
      setHasCameraPermission(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleMatchMachine = (machine: Machine) => {
    setScannedSuccess(machine);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
    setTimeout(() => {
      onSelectMachine(machine);
      onClose();
    }, 600);
  };

  if (!isOpen) return null;

  const filteredMachines = machines.filter(m =>
    m.internalCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.brand.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-5 space-y-4 shadow-2xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Escáner de Autoelevador</h3>
              <p className="text-[10px] text-slate-400">Apunte al código QR del tablero o seleccione su unidad</p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1.5 text-slate-400 hover:text-white rounded-xl bg-slate-800/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visor de Cámara */}
        <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
          {hasCameraPermission ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {/* Retículo de puntería QR */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-44 h-44 border-2 border-dashed border-amber-400/80 rounded-2xl relative flex items-center justify-center shadow-lg">
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-amber-400 rounded-tl" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-amber-400 rounded-tr" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-amber-400 rounded-bl" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-amber-400 rounded-br" />
                  
                  {/* Línea láser de escaneo animada */}
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-pulse" />
                </div>
              </div>
            </>
          ) : (
            <div className="text-center p-6 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-300 font-bold">Cámara no disponible en este dispositivo</p>
              <p className="text-[11px] text-slate-500">
                Seleccione el autoelevador directamente de la lista rápida abajo.
              </p>
            </div>
          )}

          {/* Feedback de Escaneo Exitoso */}
          {scannedSuccess && (
            <div className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center text-center p-4 animate-in fade-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-2 animate-bounce" />
              <div className="text-base font-black text-white">{scannedSuccess.internalCode}</div>
              <div className="text-xs text-emerald-300 font-bold">¡Unidad Identificada! Cargando planilla...</div>
            </div>
          )}
        </div>

        {/* Buscador y Selección Rápida en 1 Toque */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por código (ej. HYSTER 8) o serie..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white"
            />
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
              Flota de la Empresa ({machines.length})
            </div>
            {filteredMachines.map(machine => (
              <button
                key={machine.id}
                type="button"
                onClick={() => handleMatchMachine(machine)}
                className="w-full p-2.5 rounded-xl bg-slate-950 hover:bg-amber-500/10 border border-slate-800 hover:border-amber-500/40 text-left transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-amber-400 transition-colors">
                      {machine.internalCode}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {machine.brand} {machine.model} · {machine.currentHours.toFixed(1)} hs
                    </div>
                  </div>
                </div>

                <div className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                  Seleccionar
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
