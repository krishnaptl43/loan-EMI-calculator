import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App'
import { registerLoanEmiWebComponent } from '../webComponent'
import { LoanEmiCalculator } from './LoanEmiCalculator'

describe('LoanEmiCalculator', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('defaults to Indian Rupee (INR) first and renders monthly EMI and total interest', () => {
    render(<LoanEmiCalculator />)

    expect(
      screen.getByRole('heading', { name: /loan emi calculator/i }),
    ).toBeInTheDocument()

    const currencySelect = screen.getByLabelText(/currency/i)
    expect(currencySelect).toHaveValue('INR')
    expect(currencySelect.querySelector('option')?.value).toBe('INR')

    expect(
      screen.getByLabelText(/loan amount/i, { selector: 'input[type="text"]' }),
    ).toHaveValue('500000')
    expect(
      screen.getByLabelText(/annual interest rate/i, {
        selector: 'input[type="text"]',
      }),
    ).toHaveValue('8.5')
    expect(
      screen.getByLabelText(/loan tenure/i, { selector: 'input[type="text"]' }),
    ).toHaveValue('20')

    expect(screen.getByText('₹4,339.12')).toBeInTheDocument()
    expect(screen.getByText(/total interest \(52\.0%\)/i)).toBeInTheDocument()
    expect(screen.getByText('₹5,41,387.88')).toBeInTheDocument()
  })

  it('supports quick Indian amount presets', async () => {
    const user = userEvent.setup()
    render(<LoanEmiCalculator />)

    await user.click(screen.getByRole('button', { name: '₹10L' }))
    expect(
      screen.getByLabelText(/loan amount/i, { selector: 'input[type="text"]' }),
    ).toHaveValue('1000000')
    expect(screen.getByText('₹8,678.23')).toBeInTheDocument()
  })

  it('validates invalid input, prevents stale output, and focuses the first invalid field on submit', async () => {
    const user = userEvent.setup()
    render(<LoanEmiCalculator />)

    const amountInput = screen.getByLabelText(/loan amount/i, {
      selector: 'input[type="text"]',
    })
    await user.clear(amountInput)
    await user.type(amountInput, '-500')

    expect(amountInput).toHaveAttribute('aria-invalid', 'true')
    expect(
      screen.getByText(/loan amount must be greater than zero/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /calculate emi/i }))
    expect(amountInput).toHaveFocus()
  })

  it('switches tenure units between years and months cleanly', async () => {
    const user = userEvent.setup()
    render(<LoanEmiCalculator />)

    const yearsBtn = screen.getByRole('button', { name: 'years' })
    const monthsBtn = screen.getByRole('button', { name: 'months' })

    expect(yearsBtn).toHaveAttribute('aria-pressed', 'true')
    expect(monthsBtn).toHaveAttribute('aria-pressed', 'false')

    await user.click(monthsBtn)

    expect(monthsBtn).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByLabelText(/loan tenure/i, { selector: 'input[type="text"]' }),
    ).toHaveValue('240')
  })

  it('resets loan values back to defaults', async () => {
    const user = userEvent.setup()
    render(<LoanEmiCalculator />)

    const rateInput = screen.getByLabelText(/annual interest rate/i, {
      selector: 'input[type="text"]',
    })
    await user.clear(rateInput)
    await user.type(rateInput, '12')
    expect(rateInput).toHaveValue('12')

    await user.click(screen.getByRole('button', { name: /^reset$/i }))
    expect(rateInput).toHaveValue('8.5')
  })

  it('supports keyboard-accessible Accessibility menu controls and Escape dismissal', async () => {
    const user = userEvent.setup()
    const { container } = render(<LoanEmiCalculator />)

    const a11yBtn = screen.getByRole('button', { name: /accessibility/i })
    expect(a11yBtn).toHaveAttribute('aria-expanded', 'false')

    await user.click(a11yBtn)
    expect(a11yBtn).toHaveAttribute('aria-expanded', 'true')

    const highContrastBtn = screen.getByRole('button', {
      name: /high contrast mode/i,
    })
    await user.click(highContrastBtn)
    expect(highContrastBtn).toHaveAttribute('aria-pressed', 'true')

    const root = container.querySelector('.emi-a11y-root')
    expect(root).toHaveAttribute('data-high-contrast', 'true')

    const largeTextBtn = screen.getByRole('button', { name: /^large$/i })
    await user.click(largeTextBtn)
    expect(root).toHaveAttribute('data-text-size', 'large')

    await user.keyboard('{Escape}')
    expect(a11yBtn).toHaveAttribute('aria-expanded', 'false')
    expect(a11yBtn).toHaveFocus()
  })

  it('passes axe-core WCAG 2.1 AA audit in default and open Accessibility menu states', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    const initialAudit = await axe.run(container, {
      rules: {
        // Color contrast in jsdom relies on computed styles; verify structural/ARIA/label rules
        'color-contrast': { enabled: false },
      },
    })
    expect(initialAudit.violations).toEqual([])

    await user.click(screen.getByRole('button', { name: /accessibility/i }))
    const openMenuAudit = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    })
    expect(openMenuAudit.violations).toEqual([])
  })

  it('registers and mounts the <loan-emi-calculator> custom element', async () => {
    registerLoanEmiWebComponent()
    expect(customElements.get('loan-emi-calculator')).toBeDefined()

    const el = document.createElement('loan-emi-calculator')
    el.setAttribute('default-amount', '100000')
    el.setAttribute('default-rate', '12')
    el.setAttribute('default-tenure', '12')
    el.setAttribute('default-tenure-unit', 'months')

    act(() => {
      document.body.appendChild(el)
    })

    await waitFor(() => {
      expect(el.textContent).toContain('₹8,884.88')
    })

    act(() => {
      el.remove()
    })
  })
})
