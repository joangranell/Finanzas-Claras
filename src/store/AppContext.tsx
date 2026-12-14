import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
    better: 'lower' | 'higher' | 'neutral';
    glossaryId?: string;
  }[];
  chartValues: {
    primaryLabel: string;
    primaryValue: number;
    secondaryLabel: string;
    secondaryValue: number;
  };
  highlightNote: string;
}

interface ToastState {
  id: number;
  text: string;
}

interface AppContextValue {
  route: RouteId;
  search: string;
  navigate: (to: RouteId, glossaryFocusId?: string) => void;
  glossaryFocusId: string | null;
  clearGlossaryFocus: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  scenarios: SavedScenario[];
  addScenario: (scenario: Omit<SavedScenario, 'id' | 'createdAt'>) => void;
  addScenariosBatch: (
    items: Omit<SavedScenario, 'id' | 'createdAt'>[],
    toastText?: string,
    analyticsEvent?: string
  ) => void;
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

const VALID_CATEGORIES: ComparisonCategory[] = [
  'hipoteca',
  'prestamo',
  'finiquito',
  'compuesto',
  'nomina',
];

function isValidScenario(item: unknown): item is SavedScenario {
  if (!item || typeof item !== 'object') return false;
  const s = item as Partial<SavedScenario>;
  return (
    typeof s.id === 'string' &&
    typeof s.name === 'string' &&
    typeof s.category === 'string' &&
    VALID_CATEGORIES.includes(s.category as ComparisonCategory) &&
    Array.isArray(s.metrics) &&
    s.metrics.length > 0 &&
    Boolean(s.chartValues) &&
    typeof s.chartValues?.primaryLabel === 'string' &&
    typeof s.chartValues?.secondaryLabel === 'string'
  );
}

function getInitialRoute(): RouteId {
  const sp = new URLSearchParams(window.location.search);
  const sim = sp.get('sim') as RouteId | null;
  if (sim && VALID_ROUTES.includes(sim)) return sim;
  return 'home';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);
  const [search, setSearch] = useState<string>(() => window.location.search);
  const [glossaryFocusId, setGlossaryFocusId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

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
      return Array.isArray(parsed) ? parsed.filter(isValidScenario) : [];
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

  // Quitar temporalmente .dark al imprimir/exportar PDF para garantizar texto oscuro sobre papel blanco
  useEffect(() => {
    let wasDark = false;
    const onBeforePrint = () => {
      wasDark = document.documentElement.classList.contains('dark');
      if (wasDark) document.documentElement.classList.remove('dark');
    };
    const onAfterPrint = () => {
      if (wasDark) document.documentElement.classList.add('dark');
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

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
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now() + Math.random(), text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((to: RouteId, focusId?: string) => {
    setRoute(to);
    if (focusId) {
      setGlossaryFocusId(focusId);
    } else if (to !== 'glosario') {
      setGlossaryFocusId(null);
    }

    const nextSearch = to === 'home' ? '' : `?sim=${to}`;
    try {
      const url = new URL(window.location.href);
      url.search = nextSearch;
      url.hash = '';
      if (url.toString() !== window.location.href) {
        window.history.pushState({ route: to }, '', url.toString());
      }
    } catch {
      // ignore history errors in restricted frames
    }
    setSearch(nextSearch);

    // Si navegamos a un término concreto del Glosario, dejamos que GlossaryPage haga scroll al término
    if (!focusId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const clearGlossaryFocus = useCallback(() => setGlossaryFocusId(null), []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      trackEvent('toggle_theme', { theme: next ? 'dark' : 'light' });
      return next;
    });
  }, []);

  const addScenario = useCallback(
    (scenario: Omit<SavedScenario, 'id' | 'createdAt'>) => {
      setScenarios((prev) => {
        const sameCategory = prev.filter((s) => s.category === scenario.category);
        const others = prev.filter((s) => s.category !== scenario.category);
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
    },
    [showToast]
  );

  const addScenariosBatch = useCallback(
    (
      items: Omit<SavedScenario, 'id' | 'createdAt'>[],
      toastText?: string,
      analyticsEvent?: string
    ) => {
      if (items.length === 0) return;
      setScenarios((prev) => {
        let next = [...prev];
        items.forEach((scenario, idx) => {
          const sameCategory = next.filter((s) => s.category === scenario.category);
          const others = next.filter((s) => s.category !== scenario.category);
          const trimmed = sameCategory.length >= 4 ? sameCategory.slice(1) : sameCategory;
          next = [
            ...others,
            ...trimmed,
            {
              ...scenario,
              id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              createdAt: Date.now() + idx,
            },
          ];
        });
        return next;
      });
      if (analyticsEvent) {
        trackEvent(analyticsEvent, { count: items.length });
      }
      if (toastText) showToast(toastText);
    },
    [showToast]
  );

  const removeScenario = useCallback((id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const clearScenariosByCategory = useCallback((category?: ComparisonCategory) => {
    if (!category) {
      setScenarios([]);
      return;
    }
    setScenarios((prev) => prev.filter((s) => s.category !== category));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      search,
      navigate,
      glossaryFocusId,
      clearGlossaryFocus,
      darkMode,
      toggleDarkMode,
      scenarios,
      addScenario,
      addScenariosBatch,
      removeScenario,
      clearScenariosByCategory,
      toastMessage: toast?.text ?? null,
      showToast,
    }),
    [
      route,
      search,
      navigate,
      glossaryFocusId,
      clearGlossaryFocus,
      darkMode,
      toggleDarkMode,
      scenarios,
      addScenario,
      addScenariosBatch,
      removeScenario,
      clearScenariosByCategory,
      toast,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
