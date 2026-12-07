import React, { createContext, useContext, useEffect, useState } from 'react';
import { trackEvent, trackPageView } from '../utils/analytics';

export type RouteId =
  | 'home'
  | 'hipoteca'
  | 'prestamo'
  | 'finiquito'
  | 'compuesto'
  | 'alquilar-comprar'
  | 'nomina'
  | 'endeudamiento'
  | 'amortizar-invertir'
  | 'subrogacion'
  | 'comparar'
  | 'glosario';

export type ComparisonCategory = 'hipoteca' | 'prestamo' | 'finiquito' | 'compuesto' | 'nomina';

export interface SavedScenario {
  id: string;
  category: ComparisonCategory;
  name: string;
  subtitle: string;
  createdAt: number;
  metrics: {
    key: string;
    label: string;
    value: number;
    formatted: string;
    /** 'lower' = menor es mejor (ej. TAE, intereses), 'higher' = mayor es mejor (ej. neto, saldo) */
    better: 'lower' | 'higher' | 'neutral';
    /** Clave del glosario opcional para explicar el concepto en el comparador */
    glossaryId?: string;
  }[];
  /** Métricas clave para la gráfica comparativa */
  chartValues: {
    primaryLabel: string;
    primaryValue: number;
    secondaryLabel: string;
    secondaryValue: number;
  };
  highlightNote: string;
}

interface AppContextValue {
  route: RouteId;
  navigate: (to: RouteId, glossaryFocusId?: string) => void;
  glossaryFocusId: string | null;
  clearGlossaryFocus: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  scenarios: SavedScenario[];
  addScenario: (scenario: Omit<SavedScenario, 'id' | 'createdAt'>) => void;
  removeScenario: (id: string) => void;
  clearScenariosByCategory: (category?: ComparisonCategory) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const STORAGE_SCENARIOS_KEY = 'finanzas_claras_scenarios_v1';
const STORAGE_THEME_KEY = 'finanzas_claras_theme_v1';

const AppContext = createContext<AppContextValue | null>(null);

const VALID_ROUTES: RouteId[] = [
  'home',
  'hipoteca',
  'prestamo',
  'finiquito',
  'compuesto',
  'alquilar-comprar',
  'nomina',
  'endeudamiento',
  'amortizar-invertir',
  'subrogacion',
  'comparar',
  'glosario',
];

function getInitialRoute(): RouteId {
  const sp = new URLSearchParams(window.location.search);
  const sim = sp.get('sim') as RouteId | null;
  if (sim && VALID_ROUTES.includes(sim)) return sim;
  return 'home';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);
  const [glossaryFocusId, setGlossaryFocusId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(scenarios));
    } catch {
      // ignore
    }
  }, [scenarios]);

  useEffect(() => {
    trackPageView(route);
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const navigate = (to: RouteId, focusId?: string) => {
    setRoute(to);
    if (focusId) {
      setGlossaryFocusId(focusId);
    } else if (to !== 'glosario') {
      setGlossaryFocusId(null);
    }

    try {
      const url = new URL(window.location.href);
      url.search = to === 'home' ? '' : `?sim=${to}`;
      url.hash = '';
      if (url.toString() !== window.location.href) {
        window.history.pushState({ route: to }, '', url.toString());
      }
    } catch {
      // ignore history errors in restricted frames
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addScenario = (scenario: Omit<SavedScenario, 'id' | 'createdAt'>) => {
    setScenarios((prev) => {
      const sameCategory = prev.filter((s) => s.category === scenario.category);
      const others = prev.filter((s) => s.category !== scenario.category);
      // Máximo 4 escenarios por categoría para mantener una comparativa clara
      const trimmed = sameCategory.length >= 4 ? sameCategory.slice(1) : sameCategory;
      const newItem: SavedScenario = {
        ...scenario,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
      };
      return [...others, ...trimmed, newItem];
    });
    trackEvent('add_to_compare', { simulator_category: scenario.category });
    showToast(`"${scenario.name}" añadido al comparador`);
  };

  const removeScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const clearScenariosByCategory = (category?: ComparisonCategory) => {
    if (!category) {
      setScenarios([]);
      return;
    }
    setScenarios((prev) => prev.filter((s) => s.category !== category));
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        glossaryFocusId,
        clearGlossaryFocus: () => setGlossaryFocusId(null),
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        scenarios,
        addScenario,
        removeScenario,
        clearScenariosByCategory,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
