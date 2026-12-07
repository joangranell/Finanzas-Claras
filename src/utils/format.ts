export function formatEur(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0 €';
  return (
    new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value) + ' €'
  );
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0 %';
  return (
    new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value) + ' %'
  );
}

export function formatNum(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Codifica parámetros de un simulador en la URL actual para compartir sin servidor
 */
export function buildShareUrl(route: string, params: Record<string, string | number | boolean>): string {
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
 * Lee los parámetros compartidos de la URL si coinciden con el simulador actual
 */
export function readShareParams(expectedRoute: string): URLSearchParams | null {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('sim') === expectedRoute) {
    return sp;
  }
  return null;
}

export function getParamNumber(sp: URLSearchParams | null, key: string, fallback: number): number {
  if (!sp) return fallback;
  const raw = sp.get(key);
  if (raw === null) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function getParamString(sp: URLSearchParams | null, key: string, fallback: string): string {
  if (!sp) return fallback;
  return sp.get(key) ?? fallback;
}

export function getParamBoolean(sp: URLSearchParams | null, key: string, fallback: boolean): boolean {
  if (!sp) return fallback;
  const raw = sp.get(key);
  if (raw === null) return fallback;
  return raw === 'true';
}
