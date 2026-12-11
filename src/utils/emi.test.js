import { describe, expect, it } from 'vitest'
import {
  calculateEmi,
  formatCurrency,
  validateLoanInputs,
} from './emi'

describe('calculateEmi', () => {
  it('calculates monthly EMI, total payment, and total interest accurately', () => {
    const result = calculateEmi({
      amount: 100_000,
      annualRate: 12,
      tenureMonths: 12,
    })

    expect(result.monthlyEmi).toBeCloseTo(8884.88, 2)
    expect(result.totalPayment).toBeCloseTo(106_618.55, 2)
    expect(result.totalInterest).toBeCloseTo(6618.55, 2)
    expect(result.principalPercentage + result.interestPercentage).toBeCloseTo(
      100,
      5,
    )
  })

  it('produces identical results for 5 years and 60 months', () => {
    const yearsResult = validateLoanInputs({
      amount: '250000',
      annualRate: '7.5',
      tenure: '5',
      tenureUnit: 'years',
    })
    const monthsResult = validateLoanInputs({
      amount: '250000',
      annualRate: '7.5',
      tenure: '60',
      tenureUnit: 'months',
    })

    expect(yearsResult.isValid).toBe(true)
    expect(monthsResult.isValid).toBe(true)
    expect(yearsResult.values).toEqual(monthsResult.values)

    const emiFromYears = calculateEmi(yearsResult.values)
    const emiFromMonths = calculateEmi(monthsResult.values)
    expect(emiFromYears.monthlyEmi).toBeCloseTo(emiFromMonths.monthlyEmi, 6)
  })
})

describe('validateLoanInputs', () => {
  it('rejects empty fields with clear error messages', () => {
    const result = validateLoanInputs({
      amount: '',
      annualRate: '   ',
      tenure: '',
      tenureUnit: 'years',
    })

    expect(result.isValid).toBe(false)
    expect(result.values).toBeNull()
    expect(result.errors.amount).toMatch(/enter a loan amount/i)
    expect(result.errors.annualRate).toMatch(/enter an annual interest rate/i)
    expect(result.errors.tenure).toMatch(/enter a loan tenure/i)
  })

  it('rejects non-numeric and scientific notation strings', () => {
    const result = validateLoanInputs({
      amount: '10e4',
      annualRate: 'abc',
      tenure: '12px',
      tenureUnit: 'months',
    })

    expect(result.isValid).toBe(false)
    expect(result.errors.amount).toMatch(/valid number/i)
    expect(result.errors.annualRate).toMatch(/valid number/i)
    expect(result.errors.tenure).toMatch(/valid whole number/i)
  })

  it('rejects out-of-range values and decimal tenures', () => {
    const result = validateLoanInputs({
      amount: '500',
      annualRate: '60',
      tenure: '2.5',
      tenureUnit: 'years',
    })

    expect(result.isValid).toBe(false)
    expect(result.errors.amount).toMatch(/between/i)
    expect(result.errors.annualRate).toMatch(/between 0\.1% and 50%/i)
    expect(result.errors.tenure).toMatch(/whole number/i)
  })

  it('formats currencies using their respective symbols', () => {
    expect(formatCurrency(1234.5, 'USD')).toContain('$')
    expect(formatCurrency(1234.5, 'INR')).toContain('₹')
    expect(formatCurrency(1234.5, 'EUR')).toContain('€')
    expect(formatCurrency(1234.5, 'GBP')).toContain('£')
  })
})
