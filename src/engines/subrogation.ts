import { calculateMonthlyPayment } from './financialMath';

export interface SubrogationInput {
  remainingPrincipal: number;
  remainingYears: number;
  currentTinPct: number;
  newTinPct: number;
  earlyCancellationFeePct: number; // Comisión por subrogación / amortización anticipada
  appraisalAndAdminCostsEur: number; // Tasación (~400 €) y posibles gastos adicionales
  currentAnnualLinkedEur: number; // Coste anual seguros actuales
  newAnnualLinkedEur: number; // Coste anual seguros en el banco nuevo
}

export interface SubrogationResult {
  currentMonthlyPayment: number;
  newMonthlyPayment: number;
  monthlyQuotaDiff: number;
  effectiveMonthlySavings: number;
  switchingCostsTotal: number;
  grossInterestSaved: number;
  netTotalSavings: number;
  breakEvenMonths: number | null;
  worthSwitching: boolean;
}

export function calculateSubrogation(input: SubrogationInput): SubrogationResult {
  const principal = Math.max(0, input.remainingPrincipal);
  const months = Math.min(480, Math.max(12, Math.round(input.remainingYears) * 12));
  const years = months / 12;

  const currentMonthlyPayment = calculateMonthlyPayment(principal, input.currentTinPct, months);
  const newMonthlyPayment = calculateMonthlyPayment(principal, input.newTinPct, months);

  const currentTotalInterest = currentMonthlyPayment * months - principal;
  const newTotalInterest = newMonthlyPayment * months - principal;
  const grossInterestSaved = currentTotalInterest - newTotalInterest;

  const cancellationFeeEur = principal * (Math.max(0, input.earlyCancellationFeePct) / 100);
  const switchingCostsTotal = cancellationFeeEur + Math.max(0, input.appraisalAndAdminCostsEur);

  const currentLinked = Math.max(0, input.currentAnnualLinkedEur);
  const newLinked = Math.max(0, input.newAnnualLinkedEur);
  const linkedAnnualDiff = currentLinked - newLinked;
  const linkedTotalDiff = linkedAnnualDiff * years;

  const monthlyQuotaDiff = currentMonthlyPayment - newMonthlyPayment;
  const effectiveMonthlySavings = monthlyQuotaDiff + linkedAnnualDiff / 12;

  const netTotalSavings = grossInterestSaved + linkedTotalDiff - switchingCostsTotal;

  const breakEvenMonths =
    effectiveMonthlySavings > 0
      ? switchingCostsTotal <= 0
        ? 0
        : Math.ceil(switchingCostsTotal / effectiveMonthlySavings)
      : null;

  return {
    currentMonthlyPayment,
    newMonthlyPayment,
    monthlyQuotaDiff,
    effectiveMonthlySavings,
    switchingCostsTotal,
    grossInterestSaved,
    netTotalSavings,
    breakEvenMonths,
    worthSwitching: netTotalSavings > 0 && breakEvenMonths !== null && breakEvenMonths <= months,
  };
}
