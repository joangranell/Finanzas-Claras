export interface DebtCapacityInput {
  monthlyNetIncome: number;
  fixedEssentials: number; // Alquiler/comida/suministros sin contar nuevas cuotas
  existingDebtsMonthly: number; // Cuotas de préstamos/tarjetas actuales
  currentSavings: number;
  referenceMortgageTinPct: number;
  referenceMortgageYears: number;
}

export interface DebtCapacityResult {
  rule50Needs: number;
  rule30Wants: number;
  rule20Savings: number;
  recommendedMaxTotalDebt: number; // 35% ingresos netos (criterio prudente Banco de España)
  comfortableMaxTotalDebt: number; // 30% ingresos netos
  availableNewQuotaSafe: number; // Capacidad libre hasta el 30%
  availableNewQuotaMax: number; // Capacidad libre hasta el 35%
  currentDebtRatioPct: number;
  emergencyFundTargetMin: number; // 3 meses de gastos fijos
  emergencyFundTargetIdeal: number; // 6 meses de gastos fijos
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

  const monthlyCoreExpenses = Math.max(1, essentials + existingDebts);
  const emergencyFundTargetMin = monthlyCoreExpenses * 3;
  const emergencyFundTargetIdeal = monthlyCoreExpenses * 6;
  const emergencyFundMonthsCovered = savings / monthlyCoreExpenses;

  let healthStatus: DebtCapacityResult['healthStatus'] = 'healthy';
  if (currentDebtRatioPct > 35 || essentials + existingDebts > income * 0.85) {
    healthStatus = 'risk';
  } else if (currentDebtRatioPct > 25 || emergencyFundMonthsCovered < 3) {
    healthStatus = 'caution';
  }

  // Capital máximo aproximado que podrías pedir de hipoteca con cuota segura (30%)
  const r = Math.max(0.01, input.referenceMortgageTinPct) / 100 / 12;
  const n = Math.max(12, Math.round(input.referenceMortgageYears) * 12);
  const factor = Math.pow(1 + r, n);
  const estimatedMaxMortgageSafe =
    availableNewQuotaSafe > 0 ? (availableNewQuotaSafe * (factor - 1)) / (r * factor) : 0;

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
