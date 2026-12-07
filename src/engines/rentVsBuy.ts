import { calculateMonthlyPayment } from './financialMath';

export interface RentVsBuyInput {
  propertyPrice: number;
  initialSavings: number;
  buyingTaxesAndCostsPct: number; // ~10% en España
  mortgageTinPct: number;
  mortgageYears: number;
  annualMaintenanceAndIbiPct: number; // ~1,2% del valor vivienda (IBI, comunidad, reparaciones)
  annualHomeAppreciationPct: number; // Revalorización esperada vivienda
  monthlyRent: number;
  annualRentIncreasePct: number;
  investmentReturnPct: number; // Rentabilidad anual al invertir la diferencia si alquilas
  horizonYears: number;
}

export interface RentVsBuyYearRow {
  year: number;
  buyNetWorth: number; // Valor vivienda - hipoteca restante
  rentNetWorth: number; // Cartera invertida si alquilas
  buyCumulativeOutflow: number;
  rentCumulativeOutflow: number;
}

export interface RentVsBuyResult {
  monthlyMortgagePayment: number;
  buyNetWorthAtHorizon: number;
  rentNetWorthAtHorizon: number;
  winner: 'buy' | 'rent' | 'tie';
  netWorthAdvantage: number;
  breakEvenYear: number | null; // Año a partir del cual comprar supera a alquilar
  yearlyComparison: RentVsBuyYearRow[];
}

export function calculateRentVsBuy(input: RentVsBuyInput): RentVsBuyResult {
  const price = Math.max(0, input.propertyPrice);
  const horizon = Math.max(1, Math.min(40, Math.round(input.horizonYears)));
  const buyingExpenses = price * (Math.max(0, input.buyingTaxesAndCostsPct) / 100);

  const downPayment = Math.max(0, Math.min(price, input.initialSavings - buyingExpenses));
  const loanAmount = Math.max(0, price - downPayment);
  const mortgageMonths = Math.max(12, Math.round(input.mortgageYears) * 12);
  const monthlyMortgage = calculateMonthlyPayment(loanAmount, input.mortgageTinPct, mortgageMonths);
  const monthlyMortgageRate = Math.max(0, input.mortgageTinPct) / 100 / 12;

  // Quien alquila invierte el capital inicial real disponible (hasta cubrir entrada + gastos de compra)
  let rentPortfolio = Math.min(Math.max(0, input.initialSavings), downPayment + buyingExpenses);
  const monthlyInvestRate = Math.max(0, input.investmentReturnPct) / 100 / 12;

  let homeValue = price;
  let mortgageBalance = loanAmount;
  let currentRent = Math.max(0, input.monthlyRent);

  let buyCumulativeOutflow = downPayment + buyingExpenses;
  let rentCumulativeOutflow = 0;

  const yearlyComparison: RentVsBuyYearRow[] = [];
  let breakEvenYear: number | null = null;

  for (let y = 1; y <= horizon; y++) {
    const monthlyMaintenance = (homeValue * (Math.max(0, input.annualMaintenanceAndIbiPct) / 100)) / 12;

    for (let m = 1; m <= 12; m++) {
      const mGlobal = (y - 1) * 12 + m;
      let mortgageOutflow = 0;

      if (mGlobal <= mortgageMonths && mortgageBalance > 0.01) {
        const interest = mortgageBalance * monthlyMortgageRate;
        const principal = Math.min(mortgageBalance, monthlyMortgage - interest);
        mortgageBalance = Math.max(0, mortgageBalance - principal);
        mortgageOutflow = principal + interest;
      }

      const totalBuyMonthCost = mortgageOutflow + monthlyMaintenance;
      const totalRentMonthCost = currentRent;

      buyCumulativeOutflow += totalBuyMonthCost;
      rentCumulativeOutflow += totalRentMonthCost;

      // Diferencia mensual: si alquilar es más barato, el inquilino invierte el ahorro;
      // si el saldo está en positivo capitaliza, si es negativo no genera rentabilidad ficticia
      const monthlyDiff = totalBuyMonthCost - totalRentMonthCost;
      rentPortfolio =
        rentPortfolio > 0
          ? rentPortfolio * (1 + monthlyInvestRate) + monthlyDiff
          : rentPortfolio + monthlyDiff;
    }

    homeValue *= 1 + input.annualHomeAppreciationPct / 100;
    currentRent *= 1 + input.annualRentIncreasePct / 100;

    // Si vendieras la vivienda al final, descontamos ~3% coste de venta orientativo para ser justos
    const buyNetWorth = homeValue * 0.97 - mortgageBalance;
    const rentNetWorth = Math.max(0, rentPortfolio);

    if (breakEvenYear === null && buyNetWorth >= rentNetWorth) {
      breakEvenYear = y;
    }

    yearlyComparison.push({
      year: y,
      buyNetWorth,
      rentNetWorth,
      buyCumulativeOutflow,
      rentCumulativeOutflow,
    });
  }

  const last = yearlyComparison[yearlyComparison.length - 1];
  const diff = last.buyNetWorth - last.rentNetWorth;
  const winner: RentVsBuyResult['winner'] =
    Math.abs(diff) < 1000 ? 'tie' : diff > 0 ? 'buy' : 'rent';

  return {
    monthlyMortgagePayment: monthlyMortgage,
    buyNetWorthAtHorizon: last.buyNetWorth,
    rentNetWorthAtHorizon: last.rentNetWorth,
    winner,
    netWorthAdvantage: Math.abs(diff),
    breakEvenYear,
    yearlyComparison,
  };
}
