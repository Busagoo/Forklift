'use client';

import React from 'react';
import { Machine, Company } from '../../types/gmao';
import { QrGeneratorService } from '../../lib/qrGenerator';
import { Printer, X, Download, ShieldCheck, Truck } from 'lucide-react';

interface ForkliftQrPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  machine: Machine | null;
  company: Company;
}

export function ForkliftQrPrintModal({
  isOpen,
  onClose,
  machine,
  company
}: ForkliftQrPrintModalProps) {
  if (!isOpen || !machine) return null;

  const stickerSvg = QrGeneratorService.generateForkliftStickerSvg({
    companyName: company.name,
    internalCode: machine.internalCode,
    serialNumber: machine.serialNumber,
    qrToken: machine.qrCodeToken || `QR-${machine.internalCode.replace(/[^a-zA-Z0-9]/g, '')}`,
    capacityKg: machine.capacityKg
  });

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Sticker QR - ${machine.internalCode}</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; display: flex; justify-content: center; align-items: center; }
              @page { size: auto; margin: 10mm; }
            }
            body { font-family: sans-serif; text-align: center; background: #fff; }
            .container { display: inline-block; padding: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            ${stickerSvg}
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-center">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-left">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Sticker QR Industrial</h3>
              <p className="text-[10px] text-slate-400">Para adherir al volante o tablero</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sticker Preview */}
        <div 
          className="bg-white rounded-2xl p-3 shadow-inner inline-block mx-auto border border-slate-200"
          dangerouslySetInnerHTML={{ __html: stickerSvg }}
        />

        <div className="text-xs text-slate-400">
          Al escanear este código con cualquier celular, la app abrirá directamente la planilla de <strong className="text-white">{machine.internalCode}</strong> con su horómetro actual.
        </div>

        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/30"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Sticker</span>
          </button>
        </div>
      </div>
    </div>
  );
}
