import React, { useEffect, useState } from 'react';
import { Scale, X } from 'lucide-react';
import { Modal } from './Modal';

interface AddToCompareModalProps {
  open: boolean;
  defaultName: string;
  subtitle: string;
  onClose: () => void;
  onConfirm: (customName: string) => void;
}

export const AddToCompareModal: React.FC<AddToCompareModalProps> = ({
  open,
  defaultName,
  subtitle,
  onClose,
  onConfirm,
}) => {
  const [name, setName] = useState(defaultName);

  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim() || defaultName;
    onConfirm(cleaned);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} ariaLabelledBy="compare-modal-title">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 grid place-items-center">
              <Scale className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="compare-modal-title" className="text-base font-extrabold text-slate-900 dark:text-white">
                Añadir para comparar
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="compare-scenario-name"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Nombre para identificar esta opción
            </label>
            <input
              id="compare-scenario-name"
              data-autofocus="true"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Banco A · Fija 2,75%"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Se guarda localmente en tu navegador (hasta 4 escenarios por tipo) para que puedas compararlos lado a lado.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-teal-700 hover:bg-teal-800 text-white shadow-sm"
            >
              Guardar en comparador
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
