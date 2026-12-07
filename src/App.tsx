import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';

const MortgagePage = lazy(() =>
  import('./pages/MortgagePage').then((m) => ({ default: m.MortgagePage }))
);
const LoanPage = lazy(() =>
  import('./pages/LoanPage').then((m) => ({ default: m.LoanPage }))
);
const SeverancePage = lazy(() =>
  import('./pages/SeverancePage').then((m) => ({ default: m.SeverancePage }))
);
const CompoundPage = lazy(() =>
  import('./pages/CompoundPage').then((m) => ({ default: m.CompoundPage }))
);
const RentVsBuyPage = lazy(() =>
  import('./pages/RentVsBuyPage').then((m) => ({ default: m.RentVsBuyPage }))
);
const PayrollPage = lazy(() =>
  import('./pages/PayrollPage').then((m) => ({ default: m.PayrollPage }))
);
const DebtCapacityPage = lazy(() =>
  import('./pages/DebtCapacityPage').then((m) => ({ default: m.DebtCapacityPage }))
);
const AmortizeVsInvestPage = lazy(() =>
  import('./pages/AmortizeVsInvestPage').then((m) => ({ default: m.AmortizeVsInvestPage }))
);
const SubrogationPage = lazy(() =>
  import('./pages/SubrogationPage').then((m) => ({ default: m.SubrogationPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const GlossaryPage = lazy(() =>
  import('./pages/GlossaryPage').then((m) => ({ default: m.GlossaryPage }))
);

const PageLoader: React.FC = () => (
  <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
    <div className="w-8 h-8 rounded-full border-3 border-teal-600 border-t-transparent animate-spin" />
    <span className="text-xs font-semibold">Cargando simulador...</span>
  </div>
);

const RouterView: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'hipoteca':
      return <MortgagePage />;
    case 'prestamo':
      return <LoanPage />;
    case 'finiquito':
      return <SeverancePage />;
    case 'compuesto':
      return <CompoundPage />;
    case 'alquilar-comprar':
      return <RentVsBuyPage />;
    case 'nomina':
      return <PayrollPage />;
    case 'endeudamiento':
      return <DebtCapacityPage />;
    case 'amortizar-invertir':
      return <AmortizeVsInvestPage />;
    case 'subrogacion':
      return <SubrogationPage />;
    case 'comparar':
      return <ComparePage />;
    case 'glosario':
      return <GlossaryPage />;
    case 'home':
    default:
      return <HomePage />;
  }
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <RouterView />
        </Suspense>
      </Layout>
    </AppProvider>
  );
};

export default App;
