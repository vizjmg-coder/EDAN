import React from 'react';
import { getAuditComparison } from '../../services/dataService';
import { CheckCircle2, AlertTriangle, X, ShieldCheck, Database } from 'lucide-react';

interface ValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ValidationModal: React.FC<ValidationModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const auditRows = getAuditComparison();
  const allMatch = auditRows.every(r => r.match);

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col my-6 max-h-[85vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-900/50 border border-emerald-700 text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Auditoría y Validación de Datos EDAN
              </h3>
              <p className="text-xs text-slate-400">
                Comparación automática entre agregaciones municipales (REPORTE 13-08) y la hoja CONSOLIDADO oficial.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Alert */}
        <div className="px-6 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Estado de consistencia:</span>
            {allMatch ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                100% de consistencia validada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-950 text-amber-300 border border-amber-800">
                <AlertTriangle className="w-3.5 h-3.5" />
                Discrepancias detectadas
              </span>
            )}
          </div>
          <span className="text-slate-500 font-mono">125 Municipios procesados</span>
        </div>

        {/* Audit Table */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-800/80 text-slate-300 border-b border-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 px-4">Indicador / Variable</th>
                  <th className="py-2.5 px-4 text-right">Dashboard (Calculado)</th>
                  <th className="py-2.5 px-4 text-right">Hoja CONSOLIDADO</th>
                  <th className="py-2.5 px-4 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {auditRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/50 transition">
                    <td className="py-2.5 px-4 font-medium text-slate-200">
                      {row.item}
                      {row.obs && (
                        <p className="text-[10px] text-slate-500 font-normal italic mt-0.5 truncate max-w-md">
                          {row.obs}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-400">
                      {row.calculated.toLocaleString('es-CO')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-300">
                      {row.consolidado.toLocaleString('es-CO')}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      {row.match ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Coincide
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" /> Dif: {row.diff}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition"
          >
            Entendido y Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
