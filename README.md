<div align="center">

# Finanzas Claras

### Simuladores Financieros Interactivos y Educativos (España · €)

**Entiende tus finanzas antes de firmar nada.**  
Una aplicación web moderna, visual y 100% privada que acerca el mundo financiero y laboral a personas no expertas combinando cálculos rigurosos en tiempo real, explicaciones en lenguaje claro y un comparador multi-escenario.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f172a)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-Vitest_Passing-10B981?style=flat-square&logo=vitest&logoColor=white)
![Privacidad](https://img.shields.io/badge/Privacidad-100%25_Local-0F766E?style=flat-square)
[![Demo Online](https://img.shields.io/badge/Demo_Online-GitHub_Pages-4F46E5?style=flat-square&logo=github&logoColor=white)](https://joangranell.github.io/Finanzas-Claras/)

**[Abrir aplicación online en GitHub Pages →](https://joangranell.github.io/Finanzas-Claras/)**

</div>

---

## ¿Qué hace diferente a Finanzas Claras?

La mayoría de calculadoras online están diseñadas para captar clientes bancarios: devuelven una cuota sin explicar de dónde sale ni qué riesgos esconde. **Finanzas Claras** nace con un enfoque **formativo y transparente**:

- **Pedagogía integrada en cada campo:** cada parámetro y métrica clave cuenta con un botón `?` que despliega qué significa, un ejemplo práctico y alertas reales (por ejemplo, la diferencia entre **TIN** y **TAE** al comparar ofertas de bancos).
- **Entrada de datos hiper-interactiva:** deslizadores sincronizados con campos numéricos, *presets* rápidos, recálculo instantáneo sin recargas y gráficos evolutivos dinámicos.
- **Comparador Multi-Escenario ("Añadir para comparar"):** guarda hasta 4 ofertas reales (ej. *Banco A Fija* vs *Banco B Mixta*), compáralas lado a lado con ganadores resaltados por métrica y obtén un veredicto claro.
- **Escenarios "¿Y si...?" (*What-If*):** prueba cambios en 1 clic (*"¿Y si el Euríbor sube +1,5%?"*, *"¿Y si acorto 5 años?"*, *"¿Y si me suben 3.000 € el salario?"*) con botón de restauración instantánea.
- **100% privado (solo frontend):** tus cifras nunca salen de tu navegador. Comparte simulaciones codificadas en el enlace o exporta informes limpios en PDF.

---

## Catálogo de Simuladores (9 herramientas)

### Simuladores Principales (Core)

| Simulador | Qué calcula y analiza | Conceptos educativos clave |
| :--- | :--- | :--- |
| **Hipotecas (Fija, Variable y Mixta)** | Cuota mensual, impuestos por Comunidad Autónoma (ITP / IVA + AJD), gastos de compra, LTV, **TAE estimada** (incluyendo apertura y seguros vinculados), test de estrés de Euríbor (`-1%`, `+1%`, `+2%`), amortización anticipada y cuadro anual. | TIN vs TAE, LTV (80%), sistema francés, Euríbor, vinculaciones, cuota vs plazo. |
| **Préstamo Personal** | Cuota fija, **TAE real** (ecuación de equivalencia de flujos), sobrecoste en € y %, semáforo de esfuerzo financiero, comparativa a 1 año menos y tabla mes a mes. | Por qué manda la TAE, la *"trampa del 0% TIN con comisión"*, tasa de esfuerzo. |
| **Finiquitos e Indemnización** | Desglose separado de días trabajados del último mes, vacaciones devengadas no disfrutadas, prorrata de pagas extra (12/14 pagas, devengo semestral o anual) e indemnización por motivo de salida (baja voluntaria, fin temporal, despido objetivo e improcedente con tramo pre-2012). | Finiquito ≠ Indemnización, exención de IRPF en indemnización, guía práctica antes de firmar (*"No conforme"*). |

### Suite Financiera Ampliada

| Simulador | Propósito |
| :--- | :--- |
| **Interés Compuesto y Ahorro** | Proyección de ahorro periódico con efecto bola de nieve, poder adquisitivo real descontando inflación y **Regla del 72**. |
| **¿Alquilar o Comprar?** | Enfrenta el patrimonio neto de comprar vivienda con hipoteca frente a alquilar e invertir el capital inicial y la diferencia mensual. |
| **Calculadora de Nómina (Bruto → Neto)** | Desglose orientativo en España de Seguridad Social e IRPF tramo a tramo, diferenciando **tipo marginal** y **tipo efectivo** para desmontar el mito de cobrar menos al subir de escalón. |
| **Capacidad de Endeudamiento** | Presupuesto **50 / 30 / 20**, cuota máxima prudente (regla del 30%–35%), hipoteca máxima orientativa y fondo de emergencia (3 a 6 meses). |
| **¿Amortizar Hipoteca o Invertir?** | Compara el ahorro garantizado de amortizar hipoteca (plazo vs cuota) frente a invertir el capital descontando impuestos del ahorro. |
| **¿Compensa cambiar de banco? (Subrogación)** | Calcula el ahorro neto total y en cuántos meses exactos recuperas los gastos de subrogación y diferencia de seguros. |

---

## Funcionalidades Transversales

- **Glosario Interactivo + Mitos Financieros:** 20 fichas detalladas con buscador, filtros por categoría y tarjetas interactivas de *"¿Verdadero o Falso?"*.
- **Comparador Persistente:** guardado automático en `localStorage`, barra flotante inferior (*Dock*), tabla comparativa con resaltado de la mejor opción por fila y gráfica de barras comparada.
- **Compartir por URL y Exportar a PDF:** generación de enlaces con los parámetros de la simulación en *query string* y estilos `@media print` optimizados para guardar informes limpios en PDF.
- **Modo Claro / Oscuro:** cambio de tema persistente con tipografía tabular (`tabular-nums`) para evitar saltos visuales al deslizar controles.

---

## Stack Tecnológico y Arquitectura

La aplicación separa estrictamente la **lógica matemática financiera pura** (testeable de forma aislada) de la **interfaz interactiva** y del **contenido educativo**:

```text
FinanceApp/
├── docs/
│   └── documento-proyecto.html       # Documento maestro de fases y especificación
├── src/
│   ├── config/brand.ts               # Configuración centralizada de marca
│   ├── content/glossary.ts           # Diccionario financiero y mitos interactivos
│   ├── engines/                      # Motores de cálculo puros (TypeScript)
│   │   ├── financialMath.ts          # Sistema francés y TAE exacta (bisección TIR)
│   │   ├── mortgage.ts               # Hipoteca fija, variable, mixta + CCAA España
│   │   ├── personalLoan.ts           # Préstamo personal y TAE con comisiones
│   │   ├── severance.ts              # Finiquito e indemnización (ET España)
│   │   ├── compound.ts               # Interés compuesto e inflación
│   │   ├── rentVsBuy.ts              # Alquilar vs Comprar
│   │   ├── payroll.ts                # Nómina Bruto → Neto (IRPF + SS España)
│   │   ├── debtCapacity.ts           # Capacidad de endeudamiento 50/30/20
│   │   ├── amortizeVsInvest.ts       # Amortizar hipoteca vs Invertir
│   │   ├── subrogation.ts            # Punto de equilibrio en subrogación
│   │   └── __tests__/engines.test.ts # Suite de tests unitarios (Vitest)
│   ├── components/
│   │   ├── layout/                   # Navbar responsive y Layout con notificaciones
│   │   └── ui/                       # SmartSlider, ConceptBadge, WhatIfBar, CompareDock
│   ├── pages/                        # 9 simuladores + Home + Comparador + Glosario
│   ├── store/AppContext.tsx          # Estado global, tema y comparador persistente
│   └── utils/format.ts               # Formato España (€ / %) y URLs compartibles
└── package.json
```

---

## Instalación y Uso Local

### Requisitos previos
- [Node.js](https://nodejs.org/) v18 o superior (probado en Node v24)
- `npm` v9 o superior

### Puesta en marcha

```bash
# 1. Clonar el repositorio
git clone https://github.com/joangranell/Finanzas-Claras.git
cd Finanzas-Claras

# 2. Instalar dependencias
npm install

# 3. Arrancar el servidor de desarrollo
npm run dev
```

### Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el entorno de desarrollo local con Vite (HMR). |
| `npm test` | Ejecuta la batería de tests unitarios de fórmulas financieras con Vitest. |
| `npm run test:watch` | Ejecuta los tests en modo observador durante el desarrollo. |
| `npm run build` | Verifica tipos con TypeScript (`tsc -b`) y genera el bundle optimizado en `dist/`. |
| `npm run preview` | Previsualiza localmente el build de producción. |

---

## Documentación del Proyecto

Puedes consultar el documento interactivo de especificación, diseño UX y hoja de ruta abriendo [`docs/documento-proyecto.html`](./docs/documento-proyecto.html) directamente en cualquier navegador.

---

## Aviso Legal y Privacidad

- **Privacidad:** Todos los cálculos se ejecutan íntegramente en el navegador del usuario. No existe backend ni envío de datos financieros personales a terceros.
- **Carácter orientativo:** Las simulaciones fiscales y laborales (ITP/IVA/AJD, tramos de IRPF, Seguridad Social y finiquitos) están basadas en normativa general española con fines **educativos y orientativos** y no sustituyen el asesoramiento financiero, fiscal o laboral profesional ni las condiciones particulares de cada convenio colectivo o entidad bancaria.

---

## Licencia

Proyecto bajo licencia **MIT**. Libre para usar, aprender y mejorar.
