<div align="center">

<a href="https://joangranell.github.io/Finanzas-Claras/">
  <img src="./docs/banner.svg" alt="Finanzas Claras — Simuladores Financieros Interactivos y Educativos" width="100%" />
</a>

<br />
<br />

<a href="https://joangranell.github.io/Finanzas-Claras/">
  <img src="https://img.shields.io/badge/PROBAR_APP_EN_VIVO-Finanzas_Claras_→-0F766E?style=for-the-badge&logo=githubpages&logoColor=white" alt="Abrir Finanzas Claras en GitHub Pages" height="40" />
</a>

<br />

### 🌐 Web publicada: [https://joangranell.github.io/Finanzas-Claras/](https://joangranell.github.io/Finanzas-Claras/)

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f172a" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vitest-14%2F14_Tests-10B981?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Privacidad-100%25_Local-0F766E?style=flat-square" alt="100% Local" />
</p>

<p>
  <a href="#-acceso-directo-a-los-simuladores">Simuladores</a> ·
  <a href="#-qué-hace-diferente-a-finanzas-claras">Enfoque Educativo</a> ·
  <a href="#-comparador-multi-escenario-y-extras">Comparador y Extras</a> ·
  <a href="#-arquitectura-y-stack">Arquitectura</a> ·
  <a href="#-instalación-local">Instalación</a>
</p>

</div>

---

> [!TIP]
> **¿Quieres probarla al instante sin instalar nada?**  
> Entra directamente en **[joangranell.github.io/Finanzas-Claras](https://joangranell.github.io/Finanzas-Claras/)** — funciona 100% en tu navegador, en ordenador y móvil, con modo claro/oscuro y sin registro.

---

## ✨ ¿Qué hace diferente a Finanzas Claras?

La mayoría de calculadoras online están diseñadas para captar clientes bancarios: devuelven una cuota sin explicar de dónde sale ni qué riesgos esconde. **Finanzas Claras** nace con carácter **educativo y formativo** para acercar las finanzas personales y laborales a personas no expertas:

| Pilar | Cómo lo vive el usuario |
| :--- | :--- |
| 🎓 **Aprender mientras simulas** | Cada campo y métrica incluye un botón **`?`** desplegable con explicación en lenguaje humano, ejemplo numérico y alertas clave (como diferenciar **TIN** y **TAE** al comparar ofertas). |
| ⚡ **Entrada de datos muy interactiva** | Controles híbridos (*slider* + campo numérico + *presets* rápidos), recálculo en vivo sin recargas y gráficas evolutivas interactivas. |
| ⚖️ **Comparador Multi-Escenario** | Pulsa **`+ Añadir para comparar`** para guardar hasta 4 ofertas de bancos y enfrentarlas lado a lado con ganadores resaltados y veredicto automático. |
| 🔮 **Escenarios "¿Y si...?" (*What-If*)** | Botones de 1 clic (*"¿Y si el Euríbor sube +1,5%?"*, *"¿Y si acorto 5 años?"*) con restauración instantánea para ver causa y efecto al momento. |
| 🔒 **100% privada y compartible** | Tus datos nunca salen de tu navegador (`localStorage`). Puedes compartir cualquier simulación mediante enlace o exportar un informe limpio en **PDF**. |

---

## 🚀 Acceso directo a los simuladores

Haz clic en cualquiera de los **9 simuladores** para abrirlo directamente en la aplicación publicada:

### 1. Simuladores Principales (Core)

| Simulador | Qué calcula y visualiza | Conceptos explicados | Acceso directo |
| :--- | :--- | :--- | :---: |
| 🏠 **Hipotecas (Fija, Variable, Mixta)** | Cuota mensual, impuestos por Comunidad Autónoma (**ITP / IVA + AJD**), LTV, **TAE estimada** (apertura + seguros), test de estrés de Euríbor (`-1%`, `+1%`, `+2%`), amortización anticipada y cuadro anual. | TIN vs TAE, LTV 80%, sistema francés, Euríbor, vinculaciones, cuota vs plazo | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=hipoteca) |
| 💳 **Préstamo Personal** | Cuota fija, **TAE real** (ecuación de equivalencia de flujos), sobrecoste total en € y %, semáforo de esfuerzo financiero, comparativa a 1 año menos y tabla mes a mes. | Por qué manda la TAE, *"trampa del 0% TIN con comisión"*, tasa de esfuerzo | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=prestamo) |
| 📄 **Finiquitos e Indemnización** | Días trabajados del último mes, vacaciones pendientes, prorrata de pagas extra (12/14, devengo semestral o anual) e indemnización por baja voluntaria, fin temporal, despido objetivo o improcedente (incluye tramo pre-2012). | Finiquito ≠ Indemnización, exención de IRPF en indemnización, guía *"No conforme"* | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=finiquito) |

### 2. Suite Financiera Ampliada

| Simulador | Para qué te sirve | Acceso directo |
| :--- | :--- | :---: |
| 📈 **Interés Compuesto y Ahorro** | Efecto bola de nieve con aportaciones mensuales, poder adquisitivo real descontando inflación y **Regla del 72**. | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=compuesto) |
| 🔑 **¿Alquilar o Comprar?** | Enfrenta el patrimonio neto de comprar vivienda con hipoteca frente a alquilar e invertir la entrada y la diferencia mensual. | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=alquilar-comprar) |
| 💼 **Nómina (Bruto → Neto)** | Desglose orientativo en España de Seguridad Social e **IRPF tramo a tramo**, desmontando el mito de cobrar menos al subir de escalón. | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=nomina) |
| 🩺 **Capacidad de Endeudamiento** | Presupuesto **50 / 30 / 20**, cuota máxima prudente (30%–35%), hipoteca máxima orientativa y fondo de emergencia (3–6 meses). | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=endeudamiento) |
| 🎯 **¿Amortizar o Invertir?** | Compara el ahorro garantizado de reducir plazo o cuota de tu hipoteca frente a invertir ese capital neto de impuestos del ahorro. | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=amortizar-invertir) |
| 🔄 **¿Cambiar de Banco? (Subrogación)** | Calcula el ahorro real incluyendo diferencia en seguros y en cuántos meses exactos recuperas los costes del cambio. | [**Abrir →**](https://joangranell.github.io/Finanzas-Claras/?sim=subrogacion) |

---

## ⚖️ Comparador Multi-Escenario y Extras

- **Comparador lado a lado** ([abrir comparador](https://joangranell.github.io/Finanzas-Claras/?sim=comparar)): guarda ofertas desde Hipotecas, Préstamos, Finiquitos, Interés Compuesto o Nómina; muestra un *dock* flotante, tabla con ganadores marcados en verde, gráfica comparativa y veredicto automático.
- **Glosario Interactivo + Mitos Financieros** ([abrir glosario](https://joangranell.github.io/Finanzas-Claras/?sim=glosario)): 20 fichas detalladas con buscador y 6 tarjetas interactivas de *Verdadero o Falso*.
- **Compartir por URL y Exportar a PDF:** codifica todos los parámetros en la dirección del navegador para compartir cálculos sin servidor y ofrece formato de impresión limpio (`@media print`).
- **Modo Claro / Oscuro:** con tipografía tabular (`tabular-nums`) para que las cifras no salten al mover los deslizadores.

---

## 🏗️ Arquitectura y Stack

Separación estricta entre **motores matemáticos puros** (100% testeados con Vitest), **contenido pedagógico** y **capa visual interactiva**.

<details>
<summary><strong>Ver estructura de carpetas del proyecto</strong></summary>

```text
Finanzas-Claras/
├── .github/workflows/
│   └── deploy-pages.yml              # CI/CD automático hacia GitHub Pages
├── docs/
│   ├── banner.svg                    # Cabecera visual del proyecto
│   └── documento-proyecto.html       # Documento maestro de fases y especificación
├── src/
│   ├── config/brand.ts               # Configuración centralizada de marca
│   ├── content/glossary.ts           # 20 términos explicados + 6 mitos financieros
│   ├── engines/                      # Fórmulas financieras puras (TypeScript)
│   │   ├── financialMath.ts          # Sistema francés y TAE exacta (bisección TIR)
│   │   ├── mortgage.ts               # Hipoteca fija, variable, mixta + CCAA España
│   │   ├── personalLoan.ts           # Préstamo personal y TAE real con comisiones
│   │   ├── severance.ts              # Finiquito e indemnización (ET España)
│   │   ├── compound.ts               # Interés compuesto, inflación y Regla del 72
│   │   ├── rentVsBuy.ts              # Alquilar vs Comprar
│   │   ├── payroll.ts                # Nómina Bruto → Neto (IRPF + SS España)
│   │   ├── debtCapacity.ts           # Capacidad de endeudamiento 50/30/20
│   │   ├── amortizeVsInvest.ts       # Amortizar hipoteca vs Invertir
│   │   ├── subrogation.ts            # Punto de equilibrio en subrogación
│   │   └── __tests__/engines.test.ts # Tests unitarios de precisión (Vitest)
│   ├── components/
│   │   ├── layout/                   # Navbar responsive y Layout con toasts
│   │   └── ui/                       # SmartSlider, ConceptBadge, WhatIfBar, CompareDock
│   ├── pages/                        # 9 simuladores + Home + Comparador + Glosario
│   ├── store/AppContext.tsx          # Estado global, tema y comparador en localStorage
│   └── utils/format.ts               # Formato España (€ / %) y URLs compartibles
└── package.json
```

</details>

---

## 💻 Instalación Local

```bash
# 1. Clonar el repositorio
git clone https://github.com/joangranell/Finanzas-Claras.git
cd Finanzas-Claras

# 2. Instalar dependencias
npm install

# 3. Arrancar servidor de desarrollo
npm run dev
```

| Script | Qué hace |
| :--- | :--- |
| `npm run dev` | Levanta el entorno local de desarrollo con Vite (HMR). |
| `npm test` | Ejecuta todos los tests unitarios de los motores financieros (`Vitest`). |
| `npm run build` | Valida tipos TypeScript (`tsc -b`) y genera el bundle optimizado en `dist/`. |
| `npm run preview` | Previsualiza localmente el build de producción. |

---

## 📄 Documentación y Aviso Legal

- **Documento de proyecto:** abre [`docs/documento-proyecto.html`](./docs/documento-proyecto.html) en tu navegador para ver la especificación completa y las fases de desarrollo.

> [!NOTE]
> **Carácter educativo y orientativo:** Todos los cálculos fiscales y laborales (ITP/IVA/AJD, IRPF, Seguridad Social, indemnizaciones y finiquitos) están basados en normativa general española con fines **formativos y orientativos**. No sustituyen el asesoramiento financiero, fiscal o laboral profesional ni las particularidades de cada convenio colectivo o entidad financiera.

---

<div align="center">

Hecho con foco en claridad financiera · Licencia **MIT**  
**[🌐 Ir a Finanzas Claras (GitHub Pages)](https://joangranell.github.io/Finanzas-Claras/)**

</div>
