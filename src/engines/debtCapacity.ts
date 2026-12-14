export interface DebtCapacityInput {
  monthlyNetIncome: number;
  fixedEssentials: number;
  existingDebtsMonthly: number;
  currentSavings: number;
  referenceMortgageTinPct: number;
  referenceMortgageYears: number;
}

export interface DebtCapacityResult {
  rule50Needs: number;
  rule30Wants: number;
  rule20Savings: number;
  recommendedMaxTotalDebt: number;
  comfortableMaxTotalDebt: number;
  availableNewQuotaSafe: number;
  availableNewQuotaMax: number;
  currentDebtRatioPct: number;
  emergencyFundTargetMin: number;
  emergencyFundTargetIdeal: number;
  emergencyFundMonthsCovered: number;
  healthStatus: 'healthy' | 'caution' | 'risk';
  estimatedMaxMortgageSafe: number;
}

export function calculateDebtCapacity(input: DebtCapacityInput): DebtCapacityResult {
  const income = Math.max(0, input.monthlyNetIncome);
  const essentials = Math.max(0, input.fixedEssentials);
  const existingDebts = Math.max(0, input.existingDebtsMonthly);
  const savings = Math.max(0, input.currentSavings);

  const rule50Needs = income * 0.5;
  const rule30Wants = income * 0.3;
  const rule20Savings = income * 0.2;

  const comfortableMaxTotalDebt = income * 0.3;
  const recommendedMaxTotalDebt = income * 0.35;

  const availableNewQuotaSafe = Math.max(0, comfortableMaxTotalDebt - existingDebts);
  const availableNewQuotaMax = Math.max(0, recommendedMaxTotalDebt - existingDebts);

  const currentDebtRatioPct = income > 0 ? (existingDebts / income) * 100 : 0;

  const monthlyCoreExpenses = essentials + existingDebts;
  const emergencyFundTargetMin = monthlyCoreExpenses * 3;
  const emergencyFundTargetIdeal = monthlyCoreExpenses * 6;
  const emergencyFundMonthsCovered =
    monthlyCoreExpenses > 0 ? savings / monthlyCoreExpenses : 0;

  let healthStatus: DebtCapacityResult['healthStatus'] = 'healthy';
  if (income <= 0 || currentDebtRatioPct > 35 || essentials + existingDebts > income * 0.85) {
    healthStatus = 'risk';
  } else if (currentDebtRatioPct > 25 || (monthlyCoreExpenses > 0 && emergencyFundMonthsCovered < 3)) {
    healthStatus = 'caution';
  }

  // Capital máximo aproximado que podrías pedir de hipoteca con cuota segura (30%)
  const tin = Math.max(0, input.referenceMortgageTinPct);
  const r = tin / 100 / 12;
  const n = Math.min(480, Math.max(12, Math.round(input.referenceMortgageYears) * 12));
  let estimatedMaxMortgageSafe = 0;
  if (availableNewQuotaSafe > 0) {
    if (r <= 0) {
      estimatedMaxMortgageSafe = availableNewQuotaSafe * n;
    } else {
      const factor = Math.pow(1 + r, n);
      estimatedMaxMortgageSafe = (availableNewQuotaSafe * (factor - 1)) / (r * factor);
    }
  }

  return {
    rule50Needs,
    rule30Wants,
    rule20Savings,
    recommendedMaxTotalDebt,
    comfortableMaxTotalDebt,
    availableNewQuotaSafe,
    availableNewQuotaMax,
    currentDebtRatioPct,
    emergencyFundTargetMin,
    emergencyFundTargetIdeal,
    emergencyFundMonthsCovered,
    healthStatus,
    estimatedMaxMortgageSafe,
  };
}
