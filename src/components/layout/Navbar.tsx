import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Menu, Moon, Scale, Sun, X } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { RouteId, useApp } from '../../store/AppContext';

interface NavSimItem {
  id: RouteId;
  label: string;
}

export const CORE_SIMULATORS: NavSimItem[] = [
  { id: 'hipoteca', label: 'Hipotecas (Fija, Variable, Mixta)' },
  { id: 'prestamo', label: 'Préstamo Personal' },
  { id: 'finiquito', label: 'Finiquitos e Indemnización' },
];

export const EXTRA_SIMULATORS: NavSimItem[] = [
  { id: 'compuesto', label: 'Interés Compuesto y Ahorro' },
  { id: 'alquilar-comprar', label: '¿Alquilar o Comprar?' },
  { id: 'nomina', label: 'Nómina (Bruto → Neto)' },
  { id: 'endeudamiento', label: 'Capacidad de Endeudamiento' },
  { id: 'amortizar-invertir', label: '¿Amortizar o Invertir?' },
  { id: 'subrogacion', label: '¿Cambiar de Banco? (Subrogación)' },
];

export const Navbar: React.FC = () => {
  const { route, navigate, darkMode, toggleDarkMode, scenarios } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, mobileOpen]);

  const isSimRoute = [...CORE_SIMULATORS, ...EXTRA_SIMULATORS].some((s) => s.id === route);

  const handleNav = (id: RouteId) => {
    navigate(id);
    setMenuOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-700 to-teal-500 text-white font-extrabold text-sm grid place-items-center shadow-sm group-hover:scale-105 transition-transform">
            {BRAND.shortMark}
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              {BRAND.name}
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {BRAND.tagline}
            </span>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
              route === 'home'
                ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            Inicio
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isSimRoute || menuOpen
                  ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              Simuladores (9)
              <ChevronDown className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute left-0 mt-2 w-[540px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-4 grid grid-cols-2 gap-4 z-20">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400 px-2 pb-2">
                      Principales
                    </p>
                    <div className="space-y-1">
                      {CORE_SIMULATORS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNav(item.id)}
                          className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                            route === item.id
                              ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="border-l border-slate-100 dark:border-slate-800 pl-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 px-2 pb-2">
                      Más herramientas
                    </p>
                    <div className="space-y-1">
                      {EXTRA_SIMULATORS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNav(item.id)}
                          className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                            route === item.id
                              ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleNav('glosario')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
              route === 'glosario'
                ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Glosario y Mitos
          </button>

          <button
            type="button"
            onClick={() => handleNav('comparar')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
              route === 'comparar'
                ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <Scale className="w-4 h-4" />
            Comparador
            {scenarios.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-600 text-white leading-none">
                {scenarios.length}
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Cambiar tema claro u oscuro"
            title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-300 hover:border-teal-500 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Abrir menú"
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-4">
          <div className="flex gap-2">
            <button type="button" onClick={() => handleNav('home')} className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 text-xs font-bold">
              Inicio
            </button>
            <button type="button" onClick={() => handleNav('glosario')} className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 text-xs font-bold">
              Glosario
            </button>
            <button type="button" onClick={() => handleNav('comparar')} className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">
              Comparar ({scenarios.length})
            </button>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Simuladores</p>
            <div className="grid grid-cols-1 gap-1">
              {[...CORE_SIMULATORS, ...EXTRA_SIMULATORS].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-left px-3 py-2 rounded-xl text-xs font-semibold ${
                    route === item.id
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
