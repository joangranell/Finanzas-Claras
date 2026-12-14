export type ContractType = 'indefinido' | 'temporal';

export interface PayrollInput {
  grossAnnualSalary: number;
  numPays: 12 | 14;
  contractType: ContractType;
  childrenUnder25: number; // Hijos a cargo (afecta al mínimo familiar)
  ageOver65: boolean;
}

export interface IrpfBracketBreakdown {
  label: string;
  ratePct: number;
  taxableInBracket: number;
  taxPaid: number;
}

export interface PayrollResult {
  grossAnnual: number;
  grossMonthly: number;
  workerSocialSecurityAnnual: number;
  workerSocialSecurityPct: number;
  solidarityContributionAnnual: number;
  taxableBaseIrpf: number;
  personalFamilyMinimum: number;
  minimumTaxDeduction: number;
  irpfAnnual: number;
  irpfEffectivePct: number;
  irpfMarginalPct: number;
  netAnnual: number;
  netMonthly: number;
  brackets: IrpfBracketBreakdown[];
  raiseDemo: {
    extraGross: number;
    extraNet: number;
  };
}

// Escala orientativa IRPF España (Estatal + Autonómica media)
const IRPF_BRACKETS = [
  { from: 0, to: 12450, rate: 0.19, label: '0 € – 12.450 €' },
  { from: 12450, to: 20200, rate: 0.24, label: '12.450 € – 20.200 €' },
  { from: 20200, to: 35200, rate: 0.30, label: '20.200 € – 35.200 €' },
  { from: 35200, to: 60000, rate: 0.37, label: '35.200 € – 60.000 €' },
  { from: 60000, to: 300000, rate: 0.45, label: '60.000 € – 300.000 €' },
  { from: 300000, to: Infinity, rate: 0.47, label: 'Más de 300.000 €' },
];

// Base máxima anual de cotización España 2026 (~5.101,20 €/mes × 12)
const MAX_ANNUAL_SS_BASE_2026 = 61214.4;

function computeProgressiveTax(amount: number): {
  total: number;
  marginalPct: number;
  brackets: IrpfBracketBreakdown[];
} {
  let total = 0;
  let marginalPct = 19;
  const brackets: IrpfBracketBreakdown[] = [];

  for (const b of IRPF_BRACKETS) {
    const taxableInBracket = Math.max(0, Math.min(amount, b.to) - b.from);
    const taxPaid = taxableInBracket * b.rate;
    total += taxPaid;
    if (taxableInBracket > 0) {
      marginalPct = Math.round(b.rate * 100);
    }
    brackets.push({
      label: b.label,
      ratePct: Math.round(b.rate * 100),
      taxableInBracket,
      taxPaid,
    });
  }

  return { total, marginalPct, brackets };
}

/**
 * Cuota de solidaridad (art. 19 bis LGSS) — parte trabajador 2026 sobre exceso de base máxima:
 * - Hasta +10% sobre base máxima: 0,19%
 * - Entre +10% y +50%: 0,21%
 * - Más de +50%: 0,24%
 */
function computeSolidarityContribution(gross: number): number {
  if (gross <= MAX_ANNUAL_SS_BASE_2026) return 0;
  const t1Max = MAX_ANNUAL_SS_BASE_2026 * 1.1;
  const t2Max = MAX_ANNUAL_SS_BASE_2026 * 1.5;

  const s1 = Math.max(0, Math.min(gross, t1Max) - MAX_ANNUAL_SS_BASE_2026);
  const s2 = Math.max(0, Math.min(gross, t2Max) - t1Max);
  const s3 = Math.max(0, gross - t2Max);

  return s1 * 0.0019 + s2 * 0.0021 + s3 * 0.0024;
}

function calcCoreNet(input: PayrollInput) {
  const gross = Math.max(0, input.grossAnnualSalary);

  // Cotización trabajador Seguridad Social 2026:
  // Contingencias comunes (4,70%) + Desempleo (1,55% ind / 1,60% temp) + FP (0,10%) + MEI 2026 (0,15%)
  const ssRate = input.contractType === 'indefinido' ? 0.065 : 0.0655;
  const ssBase = Math.min(gross, MAX_ANNUAL_SS_BASE_2026);
  const solidarityAnnual = computeSolidarityContribution(gross);
  const ssAnnual = ssBase * ssRate + solidarityAnnual;

  // Rendimiento neto del trabajo: 2.000 € gastos deducibles + reducción art. 20 LIRPF (dos pendientes)
  const afterSS = Math.max(0, gross - ssAnnual);
  let workExpenseReduction = Math.min(afterSS, 2000);
  if (afterSS <= 14852) {
    workExpenseReduction += 7302;
  } else if (afterSS <= 17673.52) {
    workExpenseReduction += 7302 - 1.75 * (afterSS - 14852);
  } else if (afterSS < 19747.5) {
    workExpenseReduction += Math.max(0, 2364.34 - 1.14 * (afterSS - 17673.52));
  }

  const taxableBase = Math.max(0, afterSS - workExpenseReduction);

  // Mínimo personal y familiar orientativo
  let minimum = 5550 + (input.ageOver65 ? 1150 : 0);
  const childAllowances = [2400, 2700, 4000, 4500];
  const childrenCount = Math.max(0, Math.round(input.childrenUnder25));
  for (let i = 0; i < childrenCount; i++) {
    minimum += childAllowances[Math.min(i, childAllowances.length - 1)];
  }

  const baseTax = computeProgressiveTax(taxableBase);
  const minimumTax = computeProgressiveTax(minimum);

  const irpfAnnual = Math.max(0, baseTax.total - minimumTax.total);
  const netAnnual = Math.max(0, gross - ssAnnual - irpfAnnual);

  return {
    gross,
    ssAnnual,
    solidarityAnnual,
    taxableBase,
    minimum,
    minimumTaxDeduction: minimumTax.total,
    irpfAnnual,
    marginalPct: irpfAnnual > 0 ? baseTax.marginalPct : 0,
    brackets: baseTax.brackets,
    netAnnual,
  };
}

export function calculatePayroll(input: PayrollInput): PayrollResult {
  const res = calcCoreNet(input);

  // Demostración educativa: ¿qué pasa si te suben 2.000 € el bruto anual?
  const raised = calcCoreNet({
    ...input,
    grossAnnualSalary: input.grossAnnualSalary + 2000,
  });

  return {
    grossAnnual: res.gross,
    grossMonthly: res.gross / input.numPays,
    workerSocialSecurityAnnual: res.ssAnnual,
    workerSocialSecurityPct: res.gross > 0 ? (res.ssAnnual / res.gross) * 100 : 0,
    solidarityContributionAnnual: res.solidarityAnnual,
    taxableBaseIrpf: res.taxableBase,
    personalFamilyMinimum: res.minimum,
    minimumTaxDeduction: res.minimumTaxDeduction,
    irpfAnnual: res.irpfAnnual,
    irpfEffectivePct: res.gross > 0 ? (res.irpfAnnual / res.gross) * 100 : 0,
    irpfMarginalPct: res.marginalPct,
    netAnnual: res.netAnnual,
    netMonthly: res.netAnnual / input.numPays,
    brackets: res.brackets,
    raiseDemo: {
      extraGross: 2000,
      extraNet: Math.max(0, raised.netAnnual - res.netAnnual),
    },
  };
}
