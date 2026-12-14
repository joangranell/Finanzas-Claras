import { annualToEquivalentMonthlyRate } from './financialMath';

export interface CompoundInput {
  initialAmount: number;
  monthlyContribution: number;
  annualReturnPct: number; // Tasa efectiva anual esperada (%)
  years: number;
  annualInflationPct: number;
}

export interface CompoundYearRow {
  year: number;
  totalContributed: number;
  interestEarned: number;
  nominalBalance: number;
  realBalance: number; // Ajustado por inflación (poder adquisitivo de hoy)
}

export interface CompoundResult {
  finalNominalBalance: number;
  finalRealBalance: number;
  totalContributed: number;
  totalInterestEarned: number;
  interestSharePct: number;
  multiplier: number;
  ruleOf72Years: number | null;
  yearlySchedule: CompoundYearRow[];
}

export function calculateCompound(input: CompoundInput): CompoundResult {
  const initial = Math.max(0, input.initialAmount);
  const monthly = Math.max(0, input.monthlyContribution);
  const years = Math.max(1, Math.min(50, Math.round(input.years)));
  // Tasa mensual equivalente efectiva: (1 + r_anual)^(1/12) - 1
  const monthlyRate = annualToEquivalentMonthlyRate(Math.max(0, input.annualReturnPct));
  const inflationRate = Math.max(0, input.annualInflationPct) / 100;

  let balance = initial;
  let contributed = initial;
  const yearlySchedule: CompoundYearRow[] = [];

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      balance = balance * (1 + monthlyRate) + monthly;
      contributed += monthly;
    }
    const realBalance = balance / Math.pow(1 + inflationRate, y);
    yearlySchedule.push({
      year: y,
      totalContributed: contributed,
      interestEarned: Math.max(0, balance - contributed),
      nominalBalance: balance,
      realBalance,
    });
  }

  const totalInterestEarned = Math.max(0, balance - contributed);
  const interestSharePct = balance > 0 ? (totalInterestEarned / balance) * 100 : 0;
  const multiplier = contributed > 0 ? balance / contributed : 1;
  const ruleOf72Years = input.annualReturnPct > 0 ? 72 / input.annualReturnPct : null;

  return {
    finalNominalBalance: balance,
    finalRealBalance: yearlySchedule[yearlySchedule.length - 1]?.realBalance ?? initial,
    totalContributed: contributed,
    totalInterestEarned,
    interestSharePct,
    multiplier,
    ruleOf72Years,
    yearlySchedule,
  };
}
