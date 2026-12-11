import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LoanEmiCalculator } from './components/LoanEmiCalculator'

const VALID_CURRENCIES = new Set(['USD', 'INR', 'EUR', 'GBP'])

/**
 * Custom Element wrapper exposing <loan-emi-calculator> as a standard Web Component.
 * Mounts in Light DOM so Tailwind CSS utilities and WCAG focus/contrast styles apply cleanly.
 */
export class LoanEmiCalculatorElement extends HTMLElement {
  root = null

  static get observedAttributes() {
    return [
      'default-amount',
      'default-rate',
      'default-tenure',
      'default-tenure-unit',
      'default-currency',
      'heading-level',
    ]
  }

  connectedCallback() {
    if (!this.root) {
      this.root = createRoot(this)
    }
    this.renderComponent()
  }

  attributeChangedCallback() {
    this.renderComponent()
  }

  disconnectedCallback() {
    this.root?.unmount()
    this.root = null
  }

  getPropsFromAttributes() {
    const defaultAmount = this.getAttribute('default-amount') ?? undefined
    const defaultRate = this.getAttribute('default-rate') ?? undefined
    const defaultTenure = this.getAttribute('default-tenure') ?? undefined

    const rawUnit = this.getAttribute('default-tenure-unit')
    const defaultTenureUnit =
      rawUnit === 'months' || rawUnit === 'years' ? rawUnit : undefined

    const rawCurrency = this.getAttribute('default-currency')?.toUpperCase()
    const defaultCurrency =
      rawCurrency && VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : undefined

    const rawHeading = this.getAttribute('heading-level')
    const headingLevel =
      rawHeading === 'h1' || rawHeading === 'h2' ? rawHeading : undefined

    return {
      defaultAmount,
      defaultRate,
      defaultTenure,
      defaultTenureUnit,
      defaultCurrency,
      headingLevel,
    }
  }

  renderComponent() {
    if (!this.root) return
    const props = this.getPropsFromAttributes()
    this.root.render(
      <StrictMode>
        <LoanEmiCalculator {...props} />
      </StrictMode>,
    )
  }
}

export function registerLoanEmiWebComponent(tagName = 'loan-emi-calculator') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement)
  }
}
