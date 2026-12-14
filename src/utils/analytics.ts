import type { RouteId } from '../store/AppContext';

export const GA_MEASUREMENT_ID =
  (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || 'G-DH687518FM';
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

let gtagLoaded = false;

export function getSavedConsent(): ConsentChoice | null {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
    return null;
  } catch {
    return null;
  }
}

function getVirtualPath(route: RouteId): string {
  return route === 'home' ? '/Finanzas-Claras/' : `/Finanzas-Claras/${route}`;
}

function getSanitizedLocation(route: RouteId): string {
  return `${window.location.origin}${getVirtualPath(route)}`;
}

/**
 * Carga gtag.js dinámicamente (Basic Consent Mode RGPD):
 * - Solo en producción (no contamina métricas en localhost/dev)
 * - Solo tras consentimiento explícito 'granted'
 */
function ensureGtagLoaded(initialRoute: RouteId): void {
  if (!import.meta.env.PROD || !GA_MEASUREMENT_ID || gtagLoaded) return;
  gtagLoaded = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };

  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });

  window.gtag('js', new Date());
  const cleanLocation = getSanitizedLocation(initialRoute);
  window.gtag('set', {
    page_location: cleanLocation,
    page_referrer: '',
    ads_data_redaction: true,
  });
  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: false,
    page_location: cleanLocation,
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

/**
 * Elimina las cookies analíticas _ga y _ga_* al revocar consentimiento (AEPD / RGPD).
 */
function clearAnalyticsCookies(): void {
  try {
    const cookies = document.cookie.split(';');
    const hostParts = window.location.hostname.split('.');
    const domains: string[] = [''];
    if (hostParts.length >= 2) {
      domains.push(window.location.hostname);
      domains.push(`.${hostParts.slice(-2).join('.')}`);
    }

    for (const raw of cookies) {
      const name = raw.split('=')[0]?.trim();
      if (!name || (!name.startsWith('_ga') && name !== '_gid')) continue;
      for (const domain of domains) {
        const domainAttr = domain ? `; domain=${domain}` : '';
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}; SameSite=Lax`;
      }
    }
  } catch {
    // ignore cookie errors in restricted contexts
  }
}

export function updateAnalyticsConsent(choice: ConsentChoice, currentRoute: RouteId): void {
  const prev = getSavedConsent();

  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // ignore storage errors
  }

  if (choice === 'granted') {
    ensureGtagLoaded(currentRoute);
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      if (prev !== 'granted') {
        trackPageView(currentRoute);
      }
    }
  } else {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }
    clearAnalyticsCookies();
  }
}

/**
 * Envía vista de página virtual por simulador SOLO si el usuario concedió consentimiento.
 * Sanitiza page_location y page_referrer para no enviar jamás query params con salarios/importes.
 */
export function trackPageView(route: RouteId): void {
  const title = ROUTE_TITLES[route] ?? 'Finanzas Claras';
  document.title = title;

  if (getSavedConsent() !== 'granted') return;
  ensureGtagLoaded(route);
  if (typeof window.gtag !== 'function') return;

  const virtualPath = getVirtualPath(route);
  const cleanLocation = getSanitizedLocation(route);

  window.gtag('set', { page_location: cleanLocation, page_referrer: '' });
  window.gtag('event', 'page_view', {
    page_title: title,
    page_path: virtualPath,
    page_location: cleanLocation,
    send_to: GA_MEASUREMENT_ID,
  });
}

/**
 * Envía eventos anónimos de interacción (categoría de simulador, exportar PDF, compartir, tema).
 * Sin importes, salarios ni datos personales.
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (getSavedConsent() !== 'granted') return;
  if (typeof window.gtag !== 'function') return;

  const cleanBase = `${window.location.origin}${window.location.pathname}`;
  window.gtag('event', eventName, {
    ...params,
    page_location: cleanBase,
    send_to: GA_MEASUREMENT_ID,
  });
}
