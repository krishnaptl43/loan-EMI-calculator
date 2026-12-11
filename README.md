# Loan EMI Calculator

An accessible Loan EMI (Equated Monthly Installment) Calculator built as both a reusable **React component** and a standard **Web Component** (`<loan-emi-calculator>`), styled with **Tailwind CSS** and **react-icons**, and designed around **WCAG 2.1 AA** guidelines.

## Features

- **Inputs & Synced Controls**:
  - **Loan Amount** (`1,000` to `100,000,000`) with numeric input, quick preset chips (`₹2L`, `₹5L`, `₹10L`, `₹25L`), range slider, and currency switcher (**INR (₹)** first by default, followed by `USD`, `EUR`, `GBP`).
  - **Annual Interest Rate** (`0.1%` to `50%` p.a.) with decimal support and slider.
  - **Loan Tenure** with **Years** (`1–30`) / **Months** (`1–360`) toggle and automatic unit conversion.
- **Input Validation**:
  - Strict numeric validation rejecting empty values, non-numeric text, negative/zero inputs, decimal tenures, and out-of-range values.
  - Inline error alerts (`role="alert"`, `aria-invalid`, `aria-describedby`) and automatic focus movement to the first invalid field on submit.
- **Outputs**:
  - **Monthly EMI**
  - **Total Interest Payable**
  - **Total Payment** (Principal + Interest)
  - **Interactive Donut Breakdown** with percentage and currency labels (never relying on color alone).
- **Accessibility Button & WCAG Compliance**:
  - Dedicated **Accessibility** button (`aria-expanded`, `aria-haspopup="dialog"`, `Escape` to close) with toggles for **High Contrast Mode**, **Text Size** (`Default`, `Large`, `XL`), **Reduce Motion**, and **Enhanced Focus Ring**.
  - Semantic landmarks, skip link, explicit `<label htmlFor>` associations, minimum `44×44px` touch targets, `tabular-nums`, and keyboard-operable controls.

## Tech Stack

- **React 19** + **JavaScript (ES2023 / JSX)**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **react-icons** (`fa`)
- **Vite** + **Vitest** + **Testing Library** + **axe-core**

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite development server
- `npm test` — Run unit, component, Web Component, and `axe-core` accessibility tests
- `npm run lint` — Run `oxlint`
- `npm run build` — Build production assets with Vite

## Usage

### As a React Component

```jsx
import { LoanEmiCalculator } from './components/LoanEmiCalculator'

export function Example() {
  return (
    <LoanEmiCalculator
      defaultAmount="500000"
      defaultRate="8.5"
      defaultTenure="20"
      defaultTenureUnit="years"
      defaultCurrency="INR"
    />
  )
}
```

### As a Web Component (`<loan-emi-calculator>`)

```html
<loan-emi-calculator
  default-amount="250000"
  default-rate="7.5"
  default-tenure="15"
  default-tenure-unit="years"
  default-currency="INR"
  heading-level="h2"
></loan-emi-calculator>
```

## EMI Formula

$$\text{EMI} = \frac{P \times r \times (1 + r)^n}{(1 + r)^n - 1}$$

Where $P$ is the loan principal, $r = \frac{\text{annualRate}}{12 \times 100}$ is the monthly interest rate, and $n$ is the tenure in months.
