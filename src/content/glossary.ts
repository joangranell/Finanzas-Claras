export interface GlossaryTerm {
  id: string;
  term: string;
  shortTitle: string;
  category: 'hipotecas' | 'prestamos' | 'laboral' | 'ahorro' | 'general';
  summary: string;
  explanation: string;
  example: string;
  watchOut?: string;
}

export interface FinancialMyth {
  id: string;
  statement: string;
  isTrue: boolean;
  verdictTitle: string;
  explanation: string;
  relatedTermId?: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'tae',
    term: 'TAE (Tasa Anual Equivalente)',
    shortTitle: 'TAE',
    category: 'general',
    summary: 'El indicador legal oficial para comparar el coste real entre dos préstamos o hipotecas.',
    explanation:
      'La TAE expresa en un único porcentaje anual el coste efectivo total de financiación. A diferencia del TIN, incluye el tipo de interés nominal, la frecuencia de los pagos, las comisiones obligatorias (apertura, estudio) y los gastos exigidos por el banco (como seguros vinculados obligatorios o tasación en hipotecas).',
    example:
      'Un préstamo al "0% TIN" con 5% de comisión de apertura a 1 año tiene una TAE cercana al 10%. Si otro banco ofrece 6% TIN sin comisiones (TAE ~6,17%), el segundo es mucho más barato aunque el primero presuma de "0%".',
    watchOut:
      'Para que dos TAE sean comparables entre bancos, debes compararlas a igual importe y plazo. En hipotecas variables la TAE se calcula asumiendo que el Euríbor no cambia, así que sirve de foto inicial pero no predice subidas futuras.',
  },
  {
    id: 'tin',
    term: 'TIN (Tipo de Interés Nominal)',
    shortTitle: 'TIN',
    category: 'general',
    summary: 'El porcentaje puro que el banco cobra por prestarte el dinero, sin incluir comisiones ni gastos.',
    explanation:
      'El TIN es el precio base del dinero prestado. Se usa directamente en la fórmula matemática para calcular tu cuota mensual de capital + intereses, pero por sí solo puede resultar engañoso porque oculta comisiones de apertura, seguros obligatorios o gastos adicionales.',
    example:
      'Si pides 15.000 € al 6% TIN durante 5 años, tu cuota mensual se calcula con ese 6% dividido entre 12 meses (0,5% mensual). Si además te cobran 300 € de apertura, el TIN sigue siendo 6%, pero la TAE sube al 7,06%.',
    watchOut:
      'Nunca elijas una hipoteca o préstamo mirando solo el TIN. Mira siempre la TAE al lado.',
  },
  {
    id: 'euribor',
    term: 'Euríbor (a 12 meses)',
    shortTitle: 'Euríbor',
    category: 'hipotecas',
    summary: 'El tipo de interés de referencia europeo al que los bancos se prestan dinero entre sí.',
    explanation:
      'En España, la inmensa mayoría de hipotecas variables y el tramo variable de las mixtas se calculan sumando el Euríbor + un diferencial fijo acordado con el banco. Cada 6 o 12 meses el banco revisa el valor publicado del Euríbor y recalcula tu cuota.',
    example:
      'Si tu hipoteca es Euríbor + 0,60% y el Euríbor está al 2,50%, pagarás un 3,10% TIN. Si al año siguiente el Euríbor sube al 3,50%, pasarás a pagar un 4,10% TIN y tu cuota mensual subirá.',
    watchOut:
      'Antes de firmar una hipoteca variable o mixta, comprueba siempre con un test de estrés si podrías pagar la cuota cómodamente si el Euríbor subiera +2%.',
  },
  {
    id: 'diferencial',
    term: 'Diferencial hipotecario',
    shortTitle: 'Diferencial',
    category: 'hipotecas',
    summary: 'El margen fijo que suma el banco al Euríbor en una hipoteca variable o mixta.',
    explanation:
      'Es la parte que depende de tu negociación con el banco y se mantiene constante durante todo el contrato (salvo que pierdas bonificaciones por cancelar seguros o cambiar la nómina).',
    example:
      'En una oferta de "Euríbor + 0,55%", el 0,55% es el diferencial.',
  },
  {
    id: 'sistema-frances',
    term: 'Sistema de amortización francés',
    shortTitle: 'Sistema Francés',
    category: 'hipotecas',
    summary: 'El método usado en casi todos los préstamos en España: cuota constante, más intereses al principio.',
    explanation:
      'Mantiene tu cuota mensual fija (mientras no cambie el tipo de interés), pero cambia su composición interna: en los primeros años la deuda es muy alta, así que gran parte de tu cuota paga intereses y poco capital. Con el paso del tiempo se invierte.',
    example:
      'En una hipoteca de 200.000 € al 3% a 25 años, el primer mes pagas 948 €, de los cuales 500 € son intereses y 448 € reducen deuda. En el último año, más de 920 € de cada cuota amortizan capital.',
    watchOut:
      'Por eso amortizar anticipadamente ahorra muchísimos más intereses en los primeros años de la hipoteca que en los últimos.',
  },
  {
    id: 'ltv',
    term: 'LTV (Loan-to-Value / % Financiación)',
    shortTitle: 'LTV',
    category: 'hipotecas',
    summary: 'Qué porcentaje del valor de la vivienda te presta el banco respecto al precio o tasación.',
    explanation:
      'En España la banca suele limitar la financiación estándar al 80% del menor valor entre precio de compra y tasación. Superar el 80% exige avales (como aval ICO jóvenes) o implica intereses más altos.',
    example:
      'Para una vivienda de 250.000 €, el 80% son 200.000 € de hipoteca. Necesitarás el 20% restante (50.000 €) más aproximadamente un 10% en impuestos y gastos (~25.000 €): unos 75.000 € ahorrados.',
  },
  {
    id: 'gastos-compra',
    term: 'Gastos e impuestos de compraventa (ITP / IVA + AJD)',
    shortTitle: 'Impuestos vivienda',
    category: 'hipotecas',
    summary: 'Dinero a fondo perdido que debes tener ahorrado aparte de la entrada (entre el 8% y el 12%).',
    explanation:
      'Si compras segunda mano pagas el ITP (Impuesto de Transmisiones Patrimoniales, que oscila entre el 3% y el 13% según Comunidad Autónoma y tramos). Si compras obra nueva pagas IVA (10% en península, 7% IGIC general en Canarias o IPSI en Ceuta/Melilla) + AJD (0,5% a 1,5%). Además se suman notaría, registro, gestoría y tasación.',
    example:
      'Un piso de segunda mano de 200.000 € en Madrid (ITP 6%) implica unos 12.000 € de impuestos + ~2.000 € de gastos. En Cataluña (ITP 10%) los impuestos suben a 20.000 € y en Comunitat Valenciana (ITP 9%) a 18.000 €.',
  },
  {
    id: 'vinculaciones',
    term: 'Bonificaciones y productos vinculados',
    shortTitle: 'Vinculaciones',
    category: 'hipotecas',
    summary: 'Descuentos en el TIN a cambio de contratar nómina, seguro de hogar, seguro de vida o alarmas con el banco.',
    explanation:
      'Los bancos ofrecen rebajas de hasta 1% en el TIN si contratas sus seguros. Aunque la cuota baja, el seguro del banco suele ser mucho más caro que uno externo. Hay que sumar cuota + coste anual del seguro para ver si realmente compensa.',
    example:
      'Si el seguro de vida del banco cuesta 600 €/año más que fuera, pero el descuento de 0,20% en tu hipoteca solo te ahorra 240 €/año, estás perdiendo 360 € cada año.',
  },
  {
    id: 'amortizacion-anticipada',
    term: 'Amortización anticipada (cuota vs plazo)',
    shortTitle: 'Amortización anticipada',
    category: 'hipotecas',
    summary: 'Aportar dinero extra para reducir tu deuda antes de tiempo.',
    explanation:
      'Al amortizar puedes elegir: reducir cuota (pagas menos cada mes y ganas liquidez inmediata) o reducir plazo (sigues pagando la misma cuota pero terminas años antes). Matemáticamente, reducir plazo ahorra siempre más intereses totales.',
    example:
      'Amortizar 10.000 € en el año 2 de una hipoteca al 3,2% ahorra casi el doble de intereses si acortas plazo que si bajas la cuota.',
  },
  {
    id: 'comision-apertura',
    term: 'Comisión de apertura y gastos de estudio',
    shortTitle: 'Comisión de apertura',
    category: 'prestamos',
    summary: 'Pago inicial que cobra la entidad por formalizar el préstamo.',
    explanation:
      'Se descuenta habitualmente del dinero recibido o se cobra el primer día. Encarece la TAE de forma especialmente fuerte en préstamos de corta duración (1 a 3 años).',
    example:
      'Un 2% de apertura en un préstamo de 10.000 € son 200 € directos que ya pagas el día 1.',
  },
  {
    id: 'tasa-esfuerzo',
    term: 'Tasa de esfuerzo financiero',
    shortTitle: 'Tasa de esfuerzo',
    category: 'general',
    summary: 'El porcentaje de tus ingresos netos mensuales que dedicas a pagar deudas.',
    explanation:
      'El Banco de España recomienda no destinar más del 30%–35% de los ingresos netos del hogar a la suma de todas las cuotas (hipoteca + coche + tarjetas). Superar ese umbral aumenta el riesgo de ahogo ante imprevistos.',
    example:
      'Con 3.000 € netos/mes en casa, la zona saludable de cuotas totales está entre 900 € (30%) y 1.050 € (35%).',
  },
  {
    id: 'finiquito-vs-indemnizacion',
    term: 'Finiquito vs Indemnización',
    shortTitle: 'Finiquito ≠ Indemnización',
    category: 'laboral',
    summary: 'Dos conceptos distintos que se suelen confundir al dejar una empresa.',
    explanation:
      'El FINIQUITO liquida lo que ya te has ganado trabajando: días del último mes, vacaciones generadas no disfrutadas y parte proporcional de pagas extra. Te corresponde SIEMPRE, incluso si dimites tú. La INDEMNIZACIÓN es una compensación adicional que solo existe en ciertos tipos de extinción (despido objetivo, improcedente o fin de contrato temporal).',
    example:
      'Si te marchas voluntariamente el 15 de abril, cobras 0 € de indemnización, pero SÍ cobras tus 15 días de abril, tus vacaciones no disfrutadas y la parte de pagas extra devengadas.',
    watchOut:
      'El finiquito tributa por IRPF como una nómina normal. La indemnización legal por despido (objetivo o improcedente) está exenta de IRPF hasta 180.000 €, pero la indemnización por fin de contrato temporal SÍ tributa por IRPF según criterio de Hacienda.',
  },
  {
    id: 'devengo-pagas',
    term: 'Devengo de pagas extraordinarias',
    shortTitle: 'Devengo pagas extra',
    category: 'laboral',
    summary: 'El periodo durante el cual se van "acumulando" las pagas de verano y Navidad.',
    explanation:
      'Si cobras en 14 pagas, cada día trabajado generas una fracción de las pagas extra. Según tu convenio colectivo el devengo puede ser semestral (enero-junio para verano y julio-diciembre para Navidad) o anual (12 meses para cada paga). Si cobras en 12 pagas, ya están prorrateadas mes a mes y no se liquidan aparte.',
    example:
      'Con devengo semestral, si te vas el 31 de marzo has acumulado exactamente la mitad de la paga de verano (3 de 6 meses).',
  },
  {
    id: 'irpf-tramos',
    term: 'IRPF progresivo (Tipo marginal vs Tipo efectivo)',
    shortTitle: 'Tramos IRPF',
    category: 'laboral',
    summary: 'Tu salario no tributa entero al último porcentaje: cada euro paga según el escalón en que cae.',
    explanation:
      'El IRPF funciona por escalones. Los primeros 12.450 € de base liquidable tributan al 19%, los siguientes hasta 20.200 € al 24%, etc. El "tipo marginal" es el porcentaje que paga tu último euro ganado; el "tipo efectivo" es la media real que acabas pagando sobre tu sueldo bruto total (siempre mucho menor).',
    example:
      'Alguien con 42.000 € brutos toca el tramo marginal del 37% en sus últimos euros, pero su IRPF efectivo real sobre todo su sueldo ronda apenas el 19%–20%.',
  },
  {
    id: 'interes-compuesto',
    term: 'Interés compuesto',
    shortTitle: 'Interés compuesto',
    category: 'ahorro',
    summary: 'Generar intereses sobre los intereses que ya has ganado antes (efecto bola de nieve).',
    explanation:
      'Cuando reinviertes las ganancias de tus ahorros, cada año la base sobre la que se calcula la rentabilidad es mayor. Al principio crece despacio, pero a partir del año 10–15 la curva se acelera de forma exponencial.',
    example:
      'Aportando 200 €/mes al 7% efectivo anual durante 25 años, pones de tu bolsillo 60.000 €, pero el saldo final supera los 156.600 €: más de 96.000 € son puro interés compuesto.',
  },
  {
    id: 'inflacion',
    term: 'Inflación y poder adquisitivo real',
    shortTitle: 'Inflación',
    category: 'ahorro',
    summary: 'La pérdida de valor del dinero a medida que suben los precios cada año.',
    explanation:
      'Si la inflación media es del 2,5% anual, 10.000 € guardados en una cuenta al 0% seguirán siendo 10.000 € dentro de 20 años, pero solo comprarán lo que hoy cuestan 6.100 €. Por eso los simuladores de largo plazo muestran saldo "nominal" y saldo "real" (a precios de hoy).',
    example:
      'Si tu inversión rinde un 6% anual pero la inflación es del 2,5%, tu ganancia real de poder adquisitivo ronda el 3,4% anual.',
  },
  {
    id: 'regla-72',
    term: 'Regla del 72',
    shortTitle: 'Regla del 72',
    category: 'ahorro',
    summary: 'Truco mental rapidísimo para saber en cuántos años se duplica tu dinero.',
    explanation:
      'Divide 72 entre la rentabilidad anual esperada y obtendrás los años aproximados necesarios para duplicar un capital invertido con interés compuesto.',
    example:
      'Al 6% anual: 72 / 6 = 12 años para duplicar. Al 8% anual: 72 / 8 = 9 años.',
  },
  {
    id: 'regla-50-30-20',
    term: 'Regla 50 / 30 / 20',
    shortTitle: 'Regla 50/30/20',
    category: 'ahorro',
    summary: 'Guía práctica para repartir tus ingresos netos mensuales sin agobios.',
    explanation:
      'Propone destinar como máximo un 50% a necesidades esenciales (vivienda, comida, suministros, transporte), un 30% a deseos y ocio, y al menos un 20% a ahorro, fondo de emergencia o inversión.',
    example:
      'Con 2.400 € netos/mes: 1.200 € necesidades, 720 € ocio/estilo de vida y 480 € ahorro.',
  },
  {
    id: 'subrogacion',
    term: 'Subrogación hipotecaria (cambiar de banco)',
    shortTitle: 'Subrogación',
    category: 'hipotecas',
    summary: 'Trasladar tu hipoteca actual a otro banco que te ofrezca un interés más bajo.',
    explanation:
      'No siempre compensa cambiar de banco por una bajada pequeña del TIN: debes comparar el ahorro en intereses (y diferencia en seguros vinculados) frente al coste del cambio (tasación y posible comisión por amortización/subrogación) para calcular en cuántos meses recuperas la inversión.',
    example:
      'Si cambiar de banco te cuesta 1.100 € y te ahorra 110 €/mes reales, en solo 10 meses ya has amortizado el cambio y todo lo demás es ahorro neto.',
  },
  {
    id: 'coste-oportunidad',
    term: 'Coste de oportunidad',
    shortTitle: 'Coste de oportunidad',
    category: 'ahorro',
    summary: 'Lo que dejas de ganar por usar tu dinero en una opción en lugar de en la mejor alternativa.',
    explanation:
      'Es clave en decisiones como "¿Alquilar o comprar?" o "¿Amortizar hipoteca o invertir?". El dinero inmovilizado en la entrada de un piso o en cancelar una hipoteca al 2,5% deja de generar rentabilidad en una inversión diversificada.',
    example:
      'Si amortizas 10.000 € de una hipoteca al 2,2% en lugar de invertirlos al 6% neto, tu coste de oportunidad es ese diferencial del 3,8% anual.',
  },
];

export const FINANCIAL_MYTHS: FinancialMyth[] = [
  {
    id: 'mito-irpf',
    statement: '"Si me suben el sueldo y salto de tramo de IRPF, acabaré cobrando menos dinero neto al mes."',
    isTrue: false,
    verdictTitle: 'FALSO · Mito muy extendido',
    explanation:
      'El IRPF es progresivo por escalones: el porcentaje más alto SOLO se aplica a los euros que superan el límite del nuevo tramo, nunca a todo tu salario. Una subida salarial siempre aumenta tu salario neto.',
    relatedTermId: 'irpf-tramos',
  },
  {
    id: 'mito-tin-cero',
    statement: '"Un préstamo al 0% TIN es siempre gratis."',
    isTrue: false,
    verdictTitle: 'FALSO · Cuidado con las comisiones',
    explanation:
      'Muchos préstamos "al 0% TIN" en comercios o concesionarios esconden comisiones de apertura del 3% al 5% o seguros obligatorios. Mira siempre la TAE: si la TAE es mayor que 0%, NO es gratis.',
    relatedTermId: 'tae',
  },
  {
    id: 'mito-finiquito-dimision',
    statement: '"Si me voy voluntariamente de mi trabajo, pierdo el derecho al finiquito."',
    isTrue: false,
    verdictTitle: 'FALSO · Nunca pierdes tu finiquito',
    explanation:
      'Lo que no cobras al dimitir es indemnización (ni paro), pero el finiquito (días trabajados del mes, vacaciones generadas no disfrutadas y parte proporcional de pagas extra) es dinero ya ganado y te corresponde siempre.',
    relatedTermId: 'finiquito-vs-indemnizacion',
  },
  {
    id: 'mito-alquilar-tirar',
    statement: '"Alquilar es siempre tirar el dinero frente a comprar."',
    isTrue: false,
    verdictTitle: 'FALSO · Depende de números y horizonte',
    explanation:
      'Al comprar también hay gastos a fondo perdido (10% impuestos de entrada, intereses hipotecarios, IBI, comunidad, derramas y coste de oportunidad del capital inmovilizado). Si vas a vivir pocos años o la entrada invertida rinde bien, alquilar puede salir mejor financieramente.',
    relatedTermId: 'coste-oportunidad',
  },
  {
    id: 'mito-amortizar-plazo',
    statement: '"Amortizar hipoteca reduciendo plazo ahorra más intereses que reduciendo cuota."',
    isTrue: true,
    verdictTitle: 'VERDADERO · Regla matemática',
    explanation:
      'Al reducir plazo mantienes la cuota alta y devuelves el capital pendiente antes, por lo que el banco cobra intereses durante menos meses. Reducir cuota da alivio mensual, pero ahorra menos intereses totales.',
    relatedTermId: 'amortizacion-anticipada',
  },
  {
    id: 'mito-seguro-banco',
    statement: '"Aceptar todos los seguros del banco para bajar el TIN siempre hace la hipoteca más barata."',
    isTrue: false,
    verdictTitle: 'FALSO · Hay que hacer cuentas con la TAE',
    explanation:
      'A menudo el sobrecoste anual de un seguro de vida o de hogar contratado con el banco supera el ahorro que genera la bonificación del 0,15% o 0,25% en el TIN.',
    relatedTermId: 'vinculaciones',
  },
];

export function getGlossaryTerm(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((t) => t.id === id);
}
