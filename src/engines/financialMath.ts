/**
 * Funciones matemáticas financieras puras (España / Norma Banco de España).
 */

/**
 * Cuota mensual bajo sistema de amortización francés (cuota constante).
 */
export function calculateMonthlyPayment(
  principal: number,
  annualTinPct: number,
  months: number
): number {
  if (principal <= 0 || months <= 0) return 0;
  const monthlyRate = annualTinPct / 100 / 12;
  if (monthlyRate <= 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

/**
 * Convierte una tasa anual efectiva (%) a tasa mensual equivalente.
 */
export function annualToEquivalentMonthlyRate(annualEffectivePct: number): number {
  if (annualEffectivePct <= 0) return 0;
  return Math.pow(1 + annualEffectivePct / 100, 1 / 12) - 1;
}

/**
 * Calcula la TAE (Tasa Anual Equivalente) real según la ecuación de equivalencia
 * de flujos (Circular 5/2012 del Banco de España):
 *   netPrincipal = sum_{k=1..n} cashflow_k / (1 + r_m)^k
 *   TAE = ((1 + r_m)^12 - 1) * 100
 *
 * Usa bisección robusta con cota superior dinámica.
 */
export function calculateEffectiveTAE(
  netPrincipalDelivered: number,
  monthlyCashflows: number[]
): number {
  if (netPrincipalDelivered <= 0 || monthlyCashflows.length === 0) return 0;

  const totalPaid = monthlyCashflows.reduce((acc, cf) => acc + cf, 0);
  if (totalPaid <= netPrincipalDelivered) return 0;

  const npv = (rm: number): number => {
    let sum = 0;
    const base = 1 + rm;
    let discount = base;
    for (let i = 0; i < monthlyCashflows.length; i++) {
      sum += monthlyCashflows[i] / discount;
      discount *= base;
    }
    return sum - netPrincipalDelivered;
  };

  let low = 0;
  let high = 0.5;

  for (let expand = 0; expand < 16 && npv(high) > 0 && high < 1000; expand++) {
    high *= 2;
  }

  for (let iter = 0; iter < 90; iter++) {
    const mid = (low + high) / 2;
    const val = npv(mid);
    if (Math.abs(val) < 1e-7) {
      low = mid;
      high = mid;
      break;
    }
    if (val > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const rm = (low + high) / 2;
  return (Math.pow(1 + rm, 12) - 1) * 100;
}

/**
 * Calcula la TAE rápida cuando todas las cuotas mensuales son constantes
 * y existen costes iniciales (comisión de apertura, tasación) y costes anuales (seguros vinculados).
 */
export function calculateConstantLoanTAE(params: {
  principal: number;
  monthlyPayment: number;
  months: number;
  upfrontFees?: number;
  annualRecurringCosts?: number;
}): number {
  const {
    principal,
    monthlyPayment,
    months,
    upfrontFees = 0,
    annualRecurringCosts = 0,
  } = params;

  const netDelivered = principal - upfrontFees;
  if (netDelivered <= 0 || months <= 0) return 0;

  const monthlyRecurring = annualRecurringCosts / 12;
  const flows = new Array<number>(months).fill(monthlyPayment + monthlyRecurring);
  return calculateEffectiveTAE(netDelivered, flows);
}
