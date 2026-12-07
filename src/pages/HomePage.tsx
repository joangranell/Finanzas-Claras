import React from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CreditCard,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { RouteId, useApp } from '../store/AppContext';

interface SimCardDef {
  id: RouteId;
  title: string;
  subtitle: string;
  concepts: string[];
  icon: React.ReactNode;
  accent: string;
  canCompare?: boolean;
}

const CORE_CARDS: SimCardDef[] = [
  {
    id: 'hipoteca',
    title: 'Simulador de Hipotecas',
    subtitle: 'Compara modalidad Fija, Variable y Mixta, impuestos por Comunidad Autónoma, test de estrés de Euríbor y amortización anticipada.',
    concepts: ['TIN vs TAE', 'LTV 80%', 'Sistema francés', 'Euríbor'],
    icon: <Home className="w-5 h-5" />,
    accent: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
    canCompare: true,
  },
  {
    id: 'prestamo',
    title: 'Préstamo Personal',
    subtitle: 'Calcula la cuota y la TAE real sumando comisiones de apertura y seguros para ver el sobrecoste auténtico antes de financiar.',
    concepts: ['TAE real', 'Comisiones', 'Tasa de esfuerzo'],
    icon: <CreditCard className="w-5 h-5" />,
    accent: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    canCompare: true,
  },
  {
    id: 'finiquito',
    title: 'Simulador de Finiquitos',
    subtitle: 'Desglosa días trabajados, vacaciones no disfrutadas, pagas extra e indemnización por despido o baja voluntaria según normativa española.',
    concepts: ['Finiquito ≠ Indemnización', 'IRPF exento', 'Devengo'],
    icon: <FileText className="w-5 h-5" />,
    accent: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    canCompare: true,
  },
];

const EXTRA_CARDS: SimCardDef[] = [
  {
    id: 'compuesto',
    title: 'Interés Compuesto y Ahorro',
    subtitle: 'Descubre cómo crece tu dinero con aportaciones periódicas, ajustado por inflación y regla del 72.',
    concepts: ['Efecto bola de nieve', 'Inflación', 'Regla del 72'],
    icon: <TrendingUp className="w-5 h-5" />,
    accent: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    canCompare: true,
  },
  {
    id: 'alquilar-comprar',
    title: '¿Alquilar o Comprar?',
    subtitle: 'Enfrenta el patrimonio neto de comprar con hipoteca frente a alquilar e invertir la entrada.',
    concepts: ['Coste de oportunidad', 'Punto de equilibrio'],
    icon: <Building2 className="w-5 h-5" />,
    accent: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  },
  {
    id: 'nomina',
    title: 'Calculadora de Nómina (Bruto → Neto)',
    subtitle: 'Desglosa tu salario en España tramo a tramo de IRPF y desmonta el mito de cobrar menos al subir de escalón.',
    concepts: ['IRPF marginal vs efectivo', 'Seguridad Social'],
    icon: <Briefcase className="w-5 h-5" />,
    accent: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
    canCompare: true,
  },
  {
    id: 'endeudamiento',
    title: 'Capacidad de Endeudamiento',
    subtitle: 'Calcula tu cuota máxima saludable (regla 30%-35%), reparto 50/30/20 y fondo de emergencia ideal.',
    concepts: ['Regla 50/30/20', 'Fondo de emergencia'],
    icon: <HeartPulse className="w-5 h-5" />,
    accent: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  },
  {
    id: 'amortizar-invertir',
    title: '¿Amortizar Hipoteca o Invertir?',
    subtitle: 'Si tienes un ahorro extra, calcula si te rinde más quitarte hipoteca (plazo vs cuota) o invertirlo.',
    concepts: ['Rentabilidad neta', 'Cuota vs Plazo'],
    icon: <Target className="w-5 h-5" />,
    accent: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  },
  {
    id: 'subrogacion',
    title: '¿Compensa cambiar de banco?',
    subtitle: 'Calcula en cuántos meses amortizas los costes de subrogación al mejorar el tipo de tu hipoteca.',
    concepts: ['Subrogación', 'Meses de retorno'],
    icon: <ArrowRightLeft className="w-5 h-5" />,
    accent: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300',
  },
];

export const HomePage: React.FC = () => {
  const { navigate, scenarios } = useApp();

  return (
    <div className="space-y-12">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-teal-800 text-white p-8 sm:p-12 shadow-xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-teal-200">
            <GraduationCap className="w-4 h-4" />
            Educación financiera interactiva · España (€)
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Entiende tus finanzas antes de firmar nada.
          </h1>

          <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-2xl">
            En <strong>{BRAND.name}</strong> no solo calculas cuotas, intereses o finiquitos al instante:
            cada parámetro explica <strong>qué significa y cómo afecta a tu bolsillo</strong>, y puedes
            guardar varios escenarios para compararlos lado a lado.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('hipoteca')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-sm transition-colors shadow-lg"
            >
              <Calculator className="w-4 h-4" />
              Empezar con Hipotecas
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('glosario')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Explorar Glosario y Mitos
            </button>

            {scenarios.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('comparar')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-sm transition-colors"
              >
                <Scale className="w-4 h-4" />
                Ver mis comparaciones ({scenarios.length})
              </button>
            )}
          </div>
        </div>

        {/* Feature highlights */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-9 pt-7 border-t border-white/15">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Botón "?" en cada concepto</p>
              <p className="text-xs text-slate-300">TIN, TAE, Euríbor o IRPF explicados con ejemplos reales sin salir de la calculadora.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Scale className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Comparador Multi-Escenario</p>
              <p className="text-xs text-slate-300">Guarda ofertas de distintos bancos y descubre con un veredicto claro cuál te conviene más.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">100% privado en tu dispositivo</p>
              <p className="text-xs text-slate-300">Sin registros ni envío de datos. Comparte tus simulaciones mediante enlace o PDF.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CORE SIMULATORS */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              Simuladores Principales
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Las 3 herramientas clave del día a día
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Todas compatibles con <strong>"Añadir para comparar"</strong>, escenarios <strong>"¿Y si...?"</strong> y exportación PDF.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CORE_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => navigate(card.id)}
              className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:shadow-lg hover:border-teal-500/70 dark:hover:border-teal-500/70 transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 rounded-2xl grid place-items-center ${card.accent}`}>
                    {card.icon}
                  </div>
                  {card.canCompare && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      Comparable
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {card.concepts.map((c) => (
                    <span
                      key={c}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 dark:text-teal-400 group-hover:translate-x-1 transition-transform">
                  Abrir simulador <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* EXTRA SIMULATORS */}
      <section className="space-y-5">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-700 dark:text-indigo-400">
            Suite Completa · Ahorro, Vivienda y Salario
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            6 simuladores más para dominar tu economía personal
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXTRA_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => navigate(card.id)}
              className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-indigo-400/80 dark:hover:border-indigo-500/70 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl grid place-items-center ${card.accent}`}>
                    {card.icon}
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {card.concepts.map((c) => (
                  <span
                    key={c}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* EDUCATIONAL CALLOUT: TIN vs TAE */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
            Regla de oro al comparar bancos
          </span>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            ¿Por qué insistimos tanto en diferenciar TIN y TAE?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            El <strong>TIN</strong> es solo el tipo de interés base. La <strong>TAE</strong> (Tasa Anual Equivalente)
            es el indicador oficial regulado que suma intereses, comisiones y gastos vinculados obligatorios para que
            puedas comparar ofertas de distintos bancos en igualdad de condiciones.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('glosario', 'tae')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 dark:bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          Leer guía TIN vs TAE y Mitos
        </button>
      </section>
    </div>
  );
};
