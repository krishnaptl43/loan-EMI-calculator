export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'en-IE', label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
}

export const EMI_LIMITS = {
  minAmount: 1000,
  maxAmount: 100_000_000,
  amountStep: 1000,
  minRate: 0.1,
  maxRate: 50,
  rateStep: 0.1,
  minTenureMonths: 1,
  maxTenureMonths: 360,
  minTenureYears: 1,
  maxTenureYears: 30,
}

export const DEFAULT_LOAN_INPUTS = {
  amount: '500000',
  annualRate: '8.5',
  tenure: '20',
  tenureUnit: 'years',
  currency: 'INR',
}

const STRICT_DECIMAL_PATTERN = /^[+-]?\d+(\.\d+)?$/

/**
 * Parses a raw user numeric string, ignoring surrounding whitespace and grouping commas.
 */
function parseStrictNumber(raw) {
  const normalized = String(raw).trim().replaceAll(',', '')
  if (!normalized || !STRICT_DECIMAL_PATTERN.test(normalized)) {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Formats a numeric value in the selected currency with consistent grouping and decimals.
 */
export function formatCurrency(value, currency, maximumFractionDigits = 2) {
  const config = CURRENCIES[currency] ?? CURRENCIES.INR
  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.code,
    minimumFractionDigits: maximumFractionDigits === 0 ? 0 : 2,
    maximumFractionDigits,
  }).format(value)
}

/**
 * Validates raw amount, interest rate, and tenure inputs against WCAG-friendly bounds.
 */
export function validateLoanInputs(inputs, currency = 'INR') {
  const errors = {}

  const parsedAmount = parseStrictNumber(inputs.amount)
  if (!String(inputs.amount).trim()) {
    errors.amount = 'Enter a loan amount.'
  } else if (parsedAmount === null) {
    errors.amount = 'Loan amount must be a valid number.'
  } else if (parsedAmount <= 0) {
    errors.amount = 'Loan amount must be greater than zero.'
  } else if (
    parsedAmount < EMI_LIMITS.minAmount ||
    parsedAmount > EMI_LIMITS.maxAmount
  ) {
    errors.amount = `Loan amount must be between ${formatCurrency(EMI_LIMITS.minAmount, currency, 0)} and ${formatCurrency(EMI_LIMITS.maxAmount, currency, 0)}.`
  }

  const parsedRate = parseStrictNumber(inputs.annualRate)
  if (!String(inputs.annualRate).trim()) {
    errors.annualRate = 'Enter an annual interest rate.'
  } else if (parsedRate === null) {
    errors.annualRate = 'Interest rate must be a valid number.'
  } else if (parsedRate < EMI_LIMITS.minRate || parsedRate > EMI_LIMITS.maxRate) {
    errors.annualRate = `Interest rate must be between ${EMI_LIMITS.minRate}% and ${EMI_LIMITS.maxRate}%.`
  }

  const minTenure =
    inputs.tenureUnit === 'years'
      ? EMI_LIMITS.minTenureYears
      : EMI_LIMITS.minTenureMonths
  const maxTenure =
    inputs.tenureUnit === 'years'
      ? EMI_LIMITS.maxTenureYears
      : EMI_LIMITS.maxTenureMonths
  const unitLabel = inputs.tenureUnit === 'years' ? 'years' : 'months'

  const parsedTenure = parseStrictNumber(inputs.tenure)
  if (!String(inputs.tenure).trim()) {
    errors.tenure = `Enter a loan tenure in ${unitLabel}.`
  } else if (parsedTenure === null) {
    errors.tenure = `Tenure must be a valid whole number of ${unitLabel}.`
  } else if (!Number.isInteger(parsedTenure)) {
    errors.tenure = `Tenure must be a whole number (no decimals) in ${unitLabel}.`
  } else if (parsedTenure < minTenure || parsedTenure > maxTenure) {
    errors.tenure = `Tenure must be between ${minTenure} and ${maxTenure} ${unitLabel}.`
  }

  const isValid =
    !errors.amount &&
    !errors.annualRate &&
    !errors.tenure &&
    parsedAmount !== null &&
    parsedRate !== null &&
    parsedTenure !== null

  if (!isValid || parsedAmount === null || parsedRate === null || parsedTenure === null) {
    return {
      isValid: false,
      errors,
      values: null,
    }
  }

  const tenureMonths =
    inputs.tenureUnit === 'years' ? parsedTenure * 12 : parsedTenure

  return {
    isValid: true,
    errors: {},
    values: {
      amount: parsedAmount,
      annualRate: parsedRate,
      tenureMonths,
    },
  }
}

/**
 * Computes monthly EMI, total interest payable, total payment, and principal/interest shares.
 */
export function calculateEmi({ amount, annualRate, tenureMonths }) {
  const monthlyRate = annualRate / 12 / 100

  let monthlyEmi
  if (monthlyRate === 0) {
    monthlyEmi = amount / tenureMonths
  } else {
    const compoundFactor = Math.pow(1 + monthlyRate, tenureMonths)
    monthlyEmi = (amount * monthlyRate * compoundFactor) / (compoundFactor - 1)
  }

  const totalPayment = monthlyEmi * tenureMonths
  const totalInterest = Math.max(0, totalPayment - amount)
  const principalPercentage = totalPayment > 0 ? (amount / totalPayment) * 100 : 100
  const interestPercentage = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0

  return {
    monthlyEmi,
    totalPayment,
    totalInterest,
    principalAmount: amount,
    principalPercentage,
    interestPercentage,
    tenureMonths,
  }
}
