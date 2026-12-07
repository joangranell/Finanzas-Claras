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
  taxableBaseIrpf: number;
  personalFamilyMinimum: number;
  irpfAnnual: number;
  irpfEffectivePct: number; // % real sobre el salario bruto
  irpfMarginalPct: number; // % del último tramo que tocas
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

const MAX_ANNUAL_SS_BASE = 58914; // Tope orientativo anual base cotización España (~4.909,50 €/mes)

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

function calcCoreNet(input: PayrollInput) {
  const gross = Math.max(0, input.grossAnnualSalary);

  // Cotización trabajador Seguridad Social:
  // Contingencias comunes (4,70%) + Desempleo (1,55% ind / 1,60% temp) + FP (0,10%) + MEI (0,13%)
  const ssRate = input.contractType === 'indefinido' ? 0.0648 : 0.0653;
  const ssBase = Math.min(gross, MAX_ANNUAL_SS_BASE);
  const ssAnnual = ssBase * ssRate;

  // Rendimiento neto del trabajo: deducción general de 2.000 € + reducción rentas bajas orientativa
  const afterSS = Math.max(0, gross - ssAnnual);
  let workExpenseReduction = 2000;
  if (afterSS <= 14852) {
    workExpenseReduction += 7302;
  } else if (afterSS < 19747.5) {
    workExpenseReduction += Math.max(0, 7302 - 1.4916 * (afterSS - 14852));
  }

  const taxableBase = Math.max(0, afterSS - workExpenseReduction);

  // Mínimo personal y familiar orientativo
  let minimum = 5550 + (input.ageOver65 ? 1150 : 0);
  const childAllowances = [2400, 2700, 4000, 4500];
  for (let i = 0; i < Math.min(6, Math.max(0, input.childrenUnder25)); i++) {
    minimum += childAllowances[Math.min(i, childAllowances.length - 1)];
  }

  const baseTax = computeProgressiveTax(taxableBase);
  const minimumTax = computeProgressiveTax(minimum);

  const irpfAnnual = Math.max(0, baseTax.total - minimumTax.total);
  const netAnnual = Math.max(0, gross - ssAnnual - irpfAnnual);

  return {
    gross,
    ssAnnual,
    taxableBase,
    minimum,
    irpfAnnual,
    marginalPct: taxableBase > 0 ? baseTax.marginalPct : 0,
    brackets: baseTax.brackets,
    netAnnual,
  };
}

export function calculatePayroll(input: PayrollInput): PayrollResult {
  const res = calcCoreNet(input);

  // Demostración educativa: ¿qué pasa si te suben 2.000 € el bruto anual?
  // Demuestra numéricamente que SIEMPRE cobras más neto al subir de tramo
  const raised = calcCoreNet({
    ...input,
    grossAnnualSalary: input.grossAnnualSalary + 2000,
  });

  return {
    grossAnnual: res.gross,
    grossMonthly: res.gross / input.numPays,
    workerSocialSecurityAnnual: res.ssAnnual,
    workerSocialSecurityPct: res.gross > 0 ? (res.ssAnnual / res.gross) * 100 : 0,
    taxableBaseIrpf: res.taxableBase,
    personalFamilyMinimum: res.minimum,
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
