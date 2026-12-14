import { annualToEquivalentMonthlyRate, calculateMonthlyPayment } from './financialMath';

export interface AmortizeVsInvestInput {
  lumpSum: number; // Dinero extra disponible hoy
  remainingMortgage: number;
  remainingYears: number;
  mortgageTinPct: number;
  earlyRepaymentFeePct: number; // Comisión por amortización anticipada (%)
  expectedGrossReturnPct: number; // Rentabilidad anual esperada de la inversión
  capitalGainsTaxPct: number; // Tipo fijo opcional si useProgressiveSpainTax === false
  useProgressiveSpainTax?: boolean; // Por defecto true: tramos reales del ahorro en España 2025-2026 (19%–30%)
}

// Base imponible del ahorro España vigente desde 01/01/2025 (Ley 7/2024: tramo superior 30%)
const SPAIN_SAVINGS_BRACKETS = [
  { from: 0, to: 6000, rate: 0.19 },
  { from: 6000, to: 50000, rate: 0.21 },
  { from: 50000, to: 200000, rate: 0.23 },
  { from: 200000, to: 300000, rate: 0.27 },
  { from: 300000, to: Infinity, rate: 0.30 },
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
    /** Beneficio neto total al final del horizonte (incluyendo reinversión de las cuotas liberadas en los meses finales) */
    netBenefit: number;
    equivalentGuaranteedReturnPct: number;
  };
  amortizeReduceQuota: {
    newMonthlyPayment: number;
    monthlySavings: number;
    grossInterestSaved: number;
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
  const remainingMortgage = Math.max(0, input.remainingMortgage);
  const years = Math.min(50, Math.max(1, Math.round(input.remainingYears)));
  const months = years * 12;
  const effectiveLumpSum = Math.min(Math.max(0, input.lumpSum), remainingMortgage);

  if (remainingMortgage <= 0 || effectiveLumpSum <= 0) {
    return {
      effectiveLumpSum: 0,
      currentMonthlyPayment: 0,
      amortizeReduceTerm: {
        monthsSaved: 0,
        grossInterestSaved: 0,
        netBenefit: 0,
        equivalentGuaranteedReturnPct: 0,
      },
      amortizeReduceQuota: {
        newMonthlyPayment: 0,
        monthlySavings: 0,
        grossInterestSaved: 0,
        netBenefit: 0,
      },
      investOption: {
        grossFinalValue: 0,
        grossGain: 0,
        taxesOnGain: 0,
        netGain: 0,
        netFinalValue: 0,
        effectiveNetReturnPct: 0,
      },
      winner: 'tie',
      advantageEur: 0,
    };
  }

  const tin = Math.max(0, input.mortgageTinPct);
  const monthlyRate = tin / 100 / 12;
  const effectiveAnnualMortgageRate = (Math.pow(1 + monthlyRate, 12) - 1) * 100;

  const currentMonthlyPayment = calculateMonthlyPayment(remainingMortgage, tin, months);
  const origTotalInterest = currentMonthlyPayment * months - remainingMortgage;
  const repaymentFee = effectiveLumpSum * (Math.max(0, input.earlyRepaymentFeePct) / 100);
  const initialOutlay = effectiveLumpSum + repaymentFee;

  const useProgressive = input.useProgressiveSpainTax !== false;
  const flatTaxRate = Math.max(0, Math.min(35, input.capitalGainsTaxPct)) / 100;
  const computeTax = (gain: number) =>
    useProgressive ? calculateSpanishSavingsTax(gain) : Math.max(0, gain) * flatTaxRate;

  const monthlyInvestRate = annualToEquivalentMonthlyRate(Math.max(0, input.expectedGrossReturnPct));
  const newBalance = Math.max(0, remainingMortgage - effectiveLumpSum);

  // A: Amortizar reduciendo cuota (y reinvirtiendo el ahorro mensual en cuota hasta el final del horizonte)
  const newPayment = calculateMonthlyPayment(newBalance, tin, months);
  const monthlySavings = Math.max(0, currentMonthlyPayment - newPayment);
  const reduceQuotaInterest = newPayment * months - newBalance;
  const reduceQuotaGrossInterestSaved = Math.max(0, origTotalInterest - reduceQuotaInterest);

  let quotaReinvested = 0;
  let quotaContrib = 0;
  for (let m = 1; m <= months; m++) {
    quotaReinvested = quotaReinvested * (1 + monthlyInvestRate) + monthlySavings;
    quotaContrib += monthlySavings;
  }
  const quotaReinvestGain = Math.max(0, quotaReinvested - quotaContrib);
  const quotaNetEndWealth = quotaReinvested - computeTax(quotaReinvestGain);
  const reduceQuotaNetBenefit = quotaNetEndWealth - initialOutlay;

  // B: Amortizar reduciendo plazo (y reinvirtiendo las cuotas liberadas durante los meses ahorrados al final)
  let bal = newBalance;
  let usedMonths = 0;
  let usedInterest = 0;
  let lastMonthPaymentDiff = 0;
  while (bal > 0.01 && usedMonths < months) {
    const intM = bal * monthlyRate;
    const prinM = Math.min(bal, currentMonthlyPayment - intM);
    if (prinM <= 0) break;
    const actualPay = prinM + intM;
    bal -= prinM;
    usedInterest += intM;
    usedMonths++;
    if (bal <= 0.01) {
      lastMonthPaymentDiff = Math.max(0, currentMonthlyPayment - actualPay);
    }
  }
  const monthsSaved = Math.max(0, months - usedMonths);
  const reduceTermGrossSaved = Math.max(0, origTotalInterest - usedInterest);

  let termReinvested = lastMonthPaymentDiff;
  let termContrib = lastMonthPaymentDiff;
  for (let m = 1; m <= monthsSaved; m++) {
    termReinvested = termReinvested * (1 + monthlyInvestRate) + currentMonthlyPayment;
    termContrib += currentMonthlyPayment;
  }
  const termReinvestGain = Math.max(0, termReinvested - termContrib);
  const termNetEndWealth = termReinvested - computeTax(termReinvestGain);
  const reduceTermNetBenefit = termNetEndWealth - initialOutlay;

  // C: Invertir el mismo desembolso inicial (effectiveLumpSum + repaymentFee) durante el mismo horizonte
  const grossReturn = Math.max(0, input.expectedGrossReturnPct) / 100;
  const grossFinalValue = initialOutlay * Math.pow(1 + grossReturn, years);
  const grossGain = Math.max(0, grossFinalValue - initialOutlay);
  const taxesOnGain = computeTax(grossGain);
  const netGain = grossGain - taxesOnGain;
  const netFinalValue = initialOutlay + netGain;
  const effectiveNetReturnPct =
    initialOutlay > 0 && years > 0
      ? (Math.pow(netFinalValue / initialOutlay, 1 / years) - 1) * 100
      : 0;

  // Comparación simétrica al mismo horizonte y con igual desembolso inicial
  const bestAmortizeNet = Math.max(reduceTermNetBenefit, reduceQuotaNetBenefit);
  const diff = netGain - bestAmortizeNet;
  const winner: AmortizeVsInvestResult['winner'] =
    Math.abs(diff) < 300 ? 'tie' : diff > 0 ? 'invest' : 'amortize';

  return {
    effectiveLumpSum,
    currentMonthlyPayment,
    amortizeReduceTerm: {
      monthsSaved,
      grossInterestSaved: reduceTermGrossSaved,
      netBenefit: reduceTermNetBenefit,
      equivalentGuaranteedReturnPct: effectiveAnnualMortgageRate,
    },
    amortizeReduceQuota: {
      newMonthlyPayment: newPayment,
      monthlySavings,
      grossInterestSaved: reduceQuotaGrossInterestSaved,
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
