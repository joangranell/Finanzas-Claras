import { trackEvent } from './analytics';

const formatterCache = new Map<number, Intl.NumberFormat>();

function getEsFormatter(decimals: number): Intl.NumberFormat {
  let fmt = formatterCache.get(decimals);
  if (!fmt) {
    fmt = new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatterCache.set(decimals, fmt);
  }
  return fmt;
}

export function formatEur(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0 €';
  return `${getEsFormatter(decimals).format(value)} €`;
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0 %';
  return `${getEsFormatter(decimals).format(value)} %`;
}

export function formatNum(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return getEsFormatter(decimals).format(value);
}

/**
 * Codifica parámetros de un simulador en la URL actual para compartir sin servidor
 */
export function buildShareUrl(
  route: string,
  params: Record<string, string | number | boolean>
): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  const sp = new URLSearchParams();
  sp.set('sim', route);
  Object.entries(params).forEach(([k, v]) => {
    sp.set(k, String(v));
  });
  url.search = sp.toString();
  return url.toString();
}

/**
 * Helper unificado para compartir cualquier simulación con feedback garantizado en try y catch.
 */
export async function shareSimulation(
  route: string,
  params: Record<string, string | number | boolean>,
  showToast: (msg: string) => void
): Promise<void> {
  const url = buildShareUrl(route, params);
  trackEvent('share_simulation', { simulator: route });
  try {
    await navigator.clipboard.writeText(url);
    showToast('Enlace de simulación copiado al portapapeles');
  } catch {
    try {
      window.history.replaceState({}, '', url);
    } catch {
      // ignore restricted history
    }
    showToast('Enlace listo en la barra de direcciones para copiar');
  }
}

/**
 * Lee los parámetros compartidos de la URL si coinciden con el simulador actual
 */
export function readShareParams(expectedRoute: string): URLSearchParams | null {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('sim') === expectedRoute) {
    return sp;
  }
  return null;
}

export function getParamNumber(
  sp: URLSearchParams | null,
  key: string,
  fallback: number,
  min?: number,
  max?: number
): number {
  if (!sp) return fallback;
  const raw = sp.get(key);
  if (raw === null || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  let clamped = n;
  if (min !== undefined) clamped = Math.max(min, clamped);
  if (max !== undefined) clamped = Math.min(max, clamped);
  return clamped;
}

export function getParamString(
  sp: URLSearchParams | null,
  key: string,
  fallback: string
): string {
  if (!sp) return fallback;
  const raw = sp.get(key);
  return raw !== null && raw.trim() !== '' ? raw : fallback;
}

export function getParamDate(
  sp: URLSearchParams | null,
  key: string,
  fallback: string
): string {
  if (!sp) return fallback;
  const raw = sp.get(key)?.trim();
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fallback;
  return raw;
}

export function getParamBoolean(
  sp: URLSearchParams | null,
  key: string,
  fallback: boolean
): boolean {
  if (!sp) return fallback;
  const raw = sp.get(key);
  if (raw === null) return fallback;
  return raw === 'true';
}
