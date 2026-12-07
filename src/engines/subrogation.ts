import { calculateMonthlyPayment } from './financialMath';

export interface SubrogationInput {
  remainingPrincipal: number;
  remainingYears: number;
  currentTinPct: number;
  newTinPct: number;
  earlyCancellationFeePct: number; // Comisión por subrogación / cancelación
  appraisalAndAdminCostsEur: number; // Tasación (~400€) + posibles gastos gestoría/registro
  currentAnnualLinkedEur: number; // Coste anual seguros actuales
  newAnnualLinkedEur: number; // Coste anual seguros en el banco nuevo
}

export interface SubrogationResult {
  currentMonthlyPayment: number;
  newMonthlyPayment: number;
  monthlyQuotaDiff: number; // Positivo si baja la cuota
  effectiveMonthlySavings: number; // Incluyendo diferencia en seguros vinculados
  switchingCostsTotal: number;
  grossInterestSaved: number;
  netTotalSavings: number; // Ahorro total real tras descontar gastos de cambio y diferencia seguros
  breakEvenMonths: number | null; // En cuántos meses amortizas el coste del cambio
  worthSwitching: boolean;
}

export function calculateSubrogation(input: SubrogationInput): SubrogationResult {
  const principal = Math.max(0, input.remainingPrincipal);
  const months = Math.max(12, Math.round(input.remainingYears) * 12);
  const years = months / 12;

  const currentMonthlyPayment = calculateMonthlyPayment(principal, input.currentTinPct, months);
  const newMonthlyPayment = calculateMonthlyPayment(principal, input.newTinPct, months);

  const currentTotalInterest = currentMonthlyPayment * months - principal;
  const newTotalInterest = newMonthlyPayment * months - principal;
  const grossInterestSaved = currentTotalInterest - newTotalInterest;

  const cancellationFeeEur = principal * (Math.max(0, input.earlyCancellationFeePct) / 100);
  const switchingCostsTotal = cancellationFeeEur + Math.max(0, input.appraisalAndAdminCostsEur);

  const linkedAnnualDiff = input.currentAnnualLinkedEur - input.newAnnualLinkedEur; // >0 si el nuevo es más barato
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
    worthSwitching: netTotalSavings > 0 && breakEvenMonths !== null && breakEvenMonths < months,
  };
}
