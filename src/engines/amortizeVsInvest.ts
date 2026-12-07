import { calculateMonthlyPayment } from './financialMath';

export interface AmortizeVsInvestInput {
  lumpSum: number; // Dinero extra disponible hoy
  remainingMortgage: number;
  remainingYears: number;
  mortgageTinPct: number;
  earlyRepaymentFeePct: number; // Comisión por amortización anticipada (%)
  expectedGrossReturnPct: number; // Rentabilidad anual esperada de la inversión
  capitalGainsTaxPct: number; // Tipo fijo opcional si useProgressiveSpainTax === false
  useProgressiveSpainTax?: boolean; // Por defecto true: tramos reales del ahorro en España (19%–28%)
}

const SPAIN_SAVINGS_BRACKETS = [
  { from: 0, to: 6000, rate: 0.19 },
  { from: 6000, to: 50000, rate: 0.21 },
  { from: 50000, to: 200000, rate: 0.23 },
  { from: 200000, to: 300000, rate: 0.27 },
  { from: 300000, to: Infinity, rate: 0.28 },
];

export function calculateSpanishSavingsTax(gain: number): number {
  if (gain <= 0) return 0;
  let tax = 0;
  for (const b of SPAIN_SAVINGS_BRACKETS) {
    const taxable = Math.max(0, Math.min(gain, b.to) - b.from);
    tax += taxable * b.rate;
  }
  return tax;
}

export interface AmortizeVsInvestResult {
  effectiveLumpSum: number;
  currentMonthlyPayment: number;
  amortizeReduceTerm: {
    monthsSaved: number;
    grossInterestSaved: number;
    netBenefit: number; // Ahorro en intereses menos comisión
    equivalentGuaranteedReturnPct: number;
  };
  amortizeReduceQuota: {
    newMonthlyPayment: number;
    monthlySavings: number;
    netBenefit: number;
  };
  investOption: {
    grossFinalValue: number;
    grossGain: number;
    taxesOnGain: number;
    netGain: number;
    netFinalValue: number;
    effectiveNetReturnPct: number;
  };
  winner: 'amortize' | 'invest' | 'tie';
  advantageEur: number;
}

export function calculateAmortizeVsInvest(
  input: AmortizeVsInvestInput
): AmortizeVsInvestResult {
  const remainingMortgage = Math.max(1000, input.remainingMortgage);
  const effectiveLumpSum = Math.min(Math.max(0, input.lumpSum), remainingMortgage);
  const months = Math.max(12, Math.round(input.remainingYears) * 12);
  const tin = Math.max(0, input.mortgageTinPct);
  const monthlyRate = tin / 100 / 12;

  const currentMonthlyPayment = calculateMonthlyPayment(remainingMortgage, tin, months);
  const origTotalInterest = currentMonthlyPayment * months - remainingMortgage;
  const repaymentFee = effectiveLumpSum * (Math.max(0, input.earlyRepaymentFeePct) / 100);

  const newBalance = Math.max(0, remainingMortgage - effectiveLumpSum);

  // A: Amortizar reduciendo cuota
  const newPayment = calculateMonthlyPayment(newBalance, tin, months);
  const reduceQuotaInterest = newPayment * months - newBalance;
  const reduceQuotaNetBenefit = Math.max(0, origTotalInterest - reduceQuotaInterest) - repaymentFee;

  // B: Amortizar reduciendo plazo
  let bal = newBalance;
  let usedMonths = 0;
  let usedInterest = 0;
  while (bal > 0.01 && usedMonths < months) {
    const intM = bal * monthlyRate;
    const prinM = Math.min(bal, currentMonthlyPayment - intM);
    if (prinM <= 0) break;
    bal -= prinM;
    usedInterest += intM;
    usedMonths++;
  }
  const reduceTermGrossSaved = Math.max(0, origTotalInterest - usedInterest);
  const reduceTermNetBenefit = reduceTermGrossSaved - repaymentFee;

  // C: Invertir el lumpSum durante el mismo horizonte (remainingYears)
  const years = months / 12;
  const grossReturn = Math.max(0, input.expectedGrossReturnPct) / 100;
  const grossFinalValue = effectiveLumpSum * Math.pow(1 + grossReturn, years);
  const grossGain = Math.max(0, grossFinalValue - effectiveLumpSum);
  const useProgressive = input.useProgressiveSpainTax !== false;
  const taxRate = Math.max(0, Math.min(35, input.capitalGainsTaxPct)) / 100;
  const taxesOnGain = useProgressive
    ? calculateSpanishSavingsTax(grossGain)
    : grossGain * taxRate;
  const netGain = grossGain - taxesOnGain;
  const netFinalValue = effectiveLumpSum + netGain;
  const effectiveNetReturnPct =
    effectiveLumpSum > 0 && years > 0
      ? (Math.pow(netFinalValue / effectiveLumpSum, 1 / years) - 1) * 100
      : 0;

  // Comparamos beneficio neto de invertir vs mejor opción de amortizar (reducir plazo)
  const diff = netGain - reduceTermNetBenefit;
  const winner: AmortizeVsInvestResult['winner'] =
    Math.abs(diff) < 300 ? 'tie' : diff > 0 ? 'invest' : 'amortize';

  return {
    effectiveLumpSum,
    currentMonthlyPayment,
    amortizeReduceTerm: {
      monthsSaved: Math.max(0, months - usedMonths),
      grossInterestSaved: reduceTermGrossSaved,
      netBenefit: reduceTermNetBenefit,
      equivalentGuaranteedReturnPct: tin,
    },
    amortizeReduceQuota: {
      newMonthlyPayment: newPayment,
      monthlySavings: Math.max(0, currentMonthlyPayment - newPayment),
      netBenefit: reduceQuotaNetBenefit,
    },
    investOption: {
      grossFinalValue,
      grossGain,
      taxesOnGain,
      netGain,
      netFinalValue,
      effectiveNetReturnPct,
    },
    winner,
    advantageEur: Math.abs(diff),
  };
}
