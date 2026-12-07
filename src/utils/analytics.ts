import { RouteId } from '../store/AppContext';

export const GA_MEASUREMENT_ID = 'G-DH687518FM';
export const CONSENT_STORAGE_KEY = 'finanzas_claras_cookie_consent_v1';

export type ConsentChoice = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const ROUTE_TITLES: Record<RouteId, string> = {
  home: 'Inicio · Finanzas Claras',
  hipoteca: 'Simulador de Hipotecas · Finanzas Claras',
  prestamo: 'Simulador de Préstamo Personal · Finanzas Claras',
  finiquito: 'Simulador de Finiquitos · Finanzas Claras',
  compuesto: 'Interés Compuesto y Ahorro · Finanzas Claras',
  'alquilar-comprar': 'Alquilar o Comprar · Finanzas Claras',
  nomina: 'Calculadora de Nómina · Finanzas Claras',
  endeudamiento: 'Capacidad de Endeudamiento · Finanzas Claras',
  'amortizar-invertir': 'Amortizar o Invertir · Finanzas Claras',
  subrogacion: 'Subrogación de Hipoteca · Finanzas Claras',
  comparar: 'Comparador Multi-Escenario · Finanzas Claras',
  glosario: 'Glosario y Mitos Financieros · Finanzas Claras',
};

export function getSavedConsent(): ConsentChoice | null {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
    return null;
  } catch {
    return null;
  }
}

export function updateAnalyticsConsent(choice: ConsentChoice, currentRoute: RouteId): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // ignore storage errors
  }

  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: choice,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    if (choice === 'granted') {
      trackPageView(currentRoute);
    }
  }
}

/**
 * Envía vista de página virtual por cada simulador en la SPA.
 * Nunca incluye parámetros con importes, salarios ni datos personales del usuario.
 */
export function trackPageView(route: RouteId): void {
  const title = ROUTE_TITLES[route] ?? 'Finanzas Claras';
  document.title = title;

  if (typeof window.gtag !== 'function') return;

  const virtualPath = route === 'home' ? '/Finanzas-Claras/' : `/Finanzas-Claras/${route}`;
  window.gtag('event', 'page_view', {
    page_title: title,
    page_path: virtualPath,
    send_to: GA_MEASUREMENT_ID,
  });
}

/**
 * Envía eventos anónimos de interacción (categoría de simulador, cambio de tema, etc.).
 * Sin valores monetarios ni información personal.
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, {
    ...params,
    send_to: GA_MEASUREMENT_ID,
  });
}
