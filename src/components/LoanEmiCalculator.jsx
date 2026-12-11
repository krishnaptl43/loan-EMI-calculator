import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  FaCalculator,
  FaCalendarAlt,
  FaCheckCircle,
  FaCoins,
  FaDollarSign,
  FaEuroSign,
  FaExclamationCircle,
  FaPercent,
  FaPoundSign,
  FaRupeeSign,
  FaUndo,
  FaWallet,
} from 'react-icons/fa'
import { AccessibilityMenu } from './AccessibilityMenu'
import { DEFAULT_A11Y_PREFERENCES } from '../utils/a11y'
import {
  calculateEmi,
  CURRENCIES,
  DEFAULT_LOAN_INPUTS,
  EMI_LIMITS,
  formatCurrency,
  validateLoanInputs,
} from '../utils/emi'

const A11Y_STORAGE_KEY = 'emi-calculator-a11y-preferences'

const AMOUNT_PRESETS = {
  INR: [
    { label: '₹2L', value: '200000' },
    { label: '₹5L', value: '500000' },
    { label: '₹10L', value: '1000000' },
    { label: '₹25L', value: '2500000' },
  ],
  USD: [
    { label: '$50K', value: '50000' },
    { label: '$100K', value: '100000' },
    { label: '$250K', value: '250000' },
    { label: '$500K', value: '500000' },
  ],
  EUR: [
    { label: '€50K', value: '50000' },
    { label: '€100K', value: '100000' },
    { label: '€250K', value: '250000' },
    { label: '€500K', value: '500000' },
  ],
  GBP: [
    { label: '£50K', value: '50000' },
    { label: '£100K', value: '100000' },
    { label: '£250K', value: '250000' },
    { label: '£500K', value: '500000' },
  ],
}

function loadInitialPreferences() {
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        highContrast: Boolean(parsed.highContrast),
        textSize:
          parsed.textSize === 'large' || parsed.textSize === 'xlarge'
            ? parsed.textSize
            : 'normal',
        reduceMotion: Boolean(parsed.reduceMotion),
        enhancedFocus: Boolean(parsed.enhancedFocus),
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return {
    ...DEFAULT_A11Y_PREFERENCES,
    reduceMotion: prefersReducedMotion,
  }
}

function CurrencyIcon({ currency }) {
  switch (currency) {
    case 'USD':
      return <FaDollarSign className="h-4 w-4" aria-hidden="true" />
    case 'EUR':
      return <FaEuroSign className="h-4 w-4" aria-hidden="true" />
    case 'GBP':
      return <FaPoundSign className="h-4 w-4" aria-hidden="true" />
    case 'INR':
    default:
      return <FaRupeeSign className="h-4 w-4" aria-hidden="true" />
  }
}

function DonutChart({ principalPercentage, interestPercentage }) {
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const principalArc = (principalPercentage / 100) * circumference
  const interestArc = (interestPercentage / 100) * circumference

  return (
    <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 140 140"
        className="h-full w-full -rotate-90"
      >
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="16"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="16"
          strokeDasharray={`${principalArc} ${circumference}`}
          strokeLinecap="butt"
          className="hc-bar-principal transition-all duration-300"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="16"
          strokeDasharray={`${interestArc} ${circumference}`}
          strokeDashoffset={-principalArc}
          strokeLinecap="butt"
          className="hc-bar-interest transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase hc-muted">
          Principal
        </span>
        <span className="text-xl font-extrabold text-white tabular-nums hc-accent-text">
          {principalPercentage.toFixed(0)}%
        </span>
      </div>
    </div>
  )
}

export function LoanEmiCalculator({
  defaultAmount = DEFAULT_LOAN_INPUTS.amount,
  defaultRate = DEFAULT_LOAN_INPUTS.annualRate,
  defaultTenure = DEFAULT_LOAN_INPUTS.tenure,
  defaultTenureUnit = DEFAULT_LOAN_INPUTS.tenureUnit,
  defaultCurrency = DEFAULT_LOAN_INPUTS.currency,
  headingLevel = 'h1',
}) {
  const [amount, setAmount] = useState(defaultAmount)
  const [annualRate, setAnnualRate] = useState(defaultRate)
  const [tenure, setTenure] = useState(defaultTenure)
  const [tenureUnit, setTenureUnit] = useState(defaultTenureUnit)
  const [currency, setCurrency] = useState(defaultCurrency)
  const [statusMessage, setStatusMessage] = useState('')
  const [a11yPreferences, setA11yPreferences] = useState(loadInitialPreferences)

  const amountInputRef = useRef(null)
  const rateInputRef = useRef(null)
  const tenureInputRef = useRef(null)

  const baseId = useId()
  const headingId = `${baseId}-heading`
  const formHeadingId = `${baseId}-form-heading`
  const resultsHeadingId = `${baseId}-results-heading`
  const currencyId = `${baseId}-currency`
  const amountId = `${baseId}-amount`
  const amountHintId = `${baseId}-amount-hint`
  const amountErrorId = `${baseId}-amount-error`
  const rateId = `${baseId}-rate`
  const rateHintId = `${baseId}-rate-hint`
  const rateErrorId = `${baseId}-rate-error`
  const tenureId = `${baseId}-tenure`
  const tenureHintId = `${baseId}-tenure-hint`
  const tenureErrorId = `${baseId}-tenure-error`

  useEffect(() => {
    try {
      window.localStorage.setItem(
        A11Y_STORAGE_KEY,
        JSON.stringify(a11yPreferences),
      )
    } catch {
      // Ignore storage errors
    }
  }, [a11yPreferences])

  const validation = useMemo(
    () =>
      validateLoanInputs(
        { amount, annualRate, tenure, tenureUnit },
        currency,
      ),
    [amount, annualRate, tenure, tenureUnit, currency],
  )

  const breakdown = useMemo(() => {
    if (!validation.isValid || !validation.values) {
      return null
    }
    return calculateEmi(validation.values)
  }, [validation])

  const sliderAmountValue = useMemo(() => {
    const num = Number(String(amount).replaceAll(',', ''))
    if (!Number.isFinite(num)) return EMI_LIMITS.minAmount
    return Math.min(EMI_LIMITS.maxAmount, Math.max(EMI_LIMITS.minAmount, num))
  }, [amount])

  const sliderRateValue = useMemo(() => {
    const num = Number(String(annualRate).replaceAll(',', ''))
    if (!Number.isFinite(num)) return EMI_LIMITS.minRate
    return Math.min(EMI_LIMITS.maxRate, Math.max(EMI_LIMITS.minRate, num))
  }, [annualRate])

  const minTenure =
    tenureUnit === 'years'
      ? EMI_LIMITS.minTenureYears
      : EMI_LIMITS.minTenureMonths
  const maxTenure =
    tenureUnit === 'years'
      ? EMI_LIMITS.maxTenureYears
      : EMI_LIMITS.maxTenureMonths

  const sliderTenureValue = useMemo(() => {
    const num = Number(String(tenure).replaceAll(',', ''))
    if (!Number.isFinite(num)) return minTenure
    return Math.min(maxTenure, Math.max(minTenure, Math.round(num)))
  }, [tenure, minTenure, maxTenure])

  const handleTenureUnitChange = (nextUnit) => {
    if (nextUnit === tenureUnit) return
    const parsed = Number(String(tenure).replaceAll(',', ''))
    if (Number.isFinite(parsed) && parsed > 0) {
      if (nextUnit === 'months') {
        const months = Math.min(
          EMI_LIMITS.maxTenureMonths,
          Math.max(EMI_LIMITS.minTenureMonths, Math.round(parsed * 12)),
        )
        setTenure(String(months))
      } else {
        const years = Math.min(
          EMI_LIMITS.maxTenureYears,
          Math.max(EMI_LIMITS.minTenureYears, Math.round(parsed / 12)),
        )
        setTenure(String(years))
      }
    }
    setTenureUnit(nextUnit)
    setStatusMessage(`Tenure unit switched to ${nextUnit}.`)
  }

  const handleCalculateSubmit = (event) => {
    event.preventDefault()

    if (!validation.isValid) {
      if (validation.errors.amount) {
        amountInputRef.current?.focus()
      } else if (validation.errors.annualRate) {
        rateInputRef.current?.focus()
      } else if (validation.errors.tenure) {
        tenureInputRef.current?.focus()
      }
      setStatusMessage('Please fix the highlighted input errors to calculate EMI.')
      return
    }

    if (breakdown) {
      setStatusMessage(
        `Calculated monthly EMI is ${formatCurrency(breakdown.monthlyEmi, currency)} and total interest is ${formatCurrency(breakdown.totalInterest, currency)}.`,
      )
    }
  }

  const handleReset = () => {
    setAmount(defaultAmount)
    setAnnualRate(defaultRate)
    setTenure(defaultTenure)
    setTenureUnit(defaultTenureUnit)
    setCurrency(defaultCurrency)
    setStatusMessage('Loan inputs reset to default values.')
  }

  const HeadingTag = headingLevel === 'h2' ? 'h2' : 'h1'
  const presets = AMOUNT_PRESETS[currency] ?? AMOUNT_PRESETS.INR

  const amountDescribedBy = validation.errors.amount
    ? `${amountHintId} ${amountErrorId}`
    : amountHintId

  const rateDescribedBy = validation.errors.annualRate
    ? `${rateHintId} ${rateErrorId}`
    : rateHintId

  const tenureDescribedBy = validation.errors.tenure
    ? `${tenureHintId} ${tenureErrorId}`
    : tenureHintId

  return (
    <section
      aria-labelledby={headingId}
      data-high-contrast={a11yPreferences.highContrast}
      data-text-size={a11yPreferences.textSize}
      data-reduce-motion={a11yPreferences.reduceMotion}
      data-enhanced-focus={a11yPreferences.enhancedFocus}
      className="emi-a11y-root hc-surface mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10"
    >
      {/* Top Bar */}
      <header className="hc-surface flex flex-col gap-4 border-b border-slate-200 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3.5">
          <div className="hc-btn-active flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
            <FaCalculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <HeadingTag
              id={headingId}
              className="text-xl font-extrabold tracking-tight text-slate-900 hc-muted sm:text-2xl"
            >
              Loan EMI Calculator
            </HeadingTag>
            <p className="text-sm text-slate-600 hc-muted">
              Plan your monthly installments and total interest at a glance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor={currencyId}
              className="text-sm font-semibold text-slate-800 hc-muted"
            >
              Currency
            </label>
            <select
              id={currencyId}
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className="hc-input min-h-[44px] rounded-full border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {Object.keys(CURRENCIES).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          <AccessibilityMenu
            preferences={a11yPreferences}
            onChange={setA11yPreferences}
            onReset={() => setA11yPreferences(DEFAULT_A11Y_PREFERENCES)}
          />
        </div>
      </header>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Pane: Clean Input Studio */}
        <form
          noValidate
          onSubmit={handleCalculateSubmit}
          aria-labelledby={formHeadingId}
          className="space-y-6 p-5 sm:p-8 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2
              id={formHeadingId}
              className="text-base font-extrabold tracking-wide text-slate-900 uppercase hc-muted"
            >
              Loan Parameters
            </h2>
            <span className="text-xs font-semibold text-slate-600 hc-muted">
              Instant &amp; Validated
            </span>
          </div>

          {/* 1. Loan Amount */}
          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={amountId}
                className="flex items-center gap-2 text-sm font-bold text-slate-900 hc-muted"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 hc-btn-active">
                  <CurrencyIcon currency={currency} />
                </span>
                Loan Amount
              </label>

              <span className="hc-surface-alt rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-900 tabular-nums hc-accent-text">
                {validation.errors.amount
                  ? 'Invalid'
                  : formatCurrency(sliderAmountValue, currency, 0)}
              </span>
            </div>

            <div className="relative mt-3 flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 text-base font-bold text-slate-700 hc-muted"
              >
                {CURRENCIES[currency].symbol}
              </span>
              <input
                ref={amountInputRef}
                id={amountId}
                name="amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={Boolean(validation.errors.amount)}
                aria-describedby={amountDescribedBy}
                className={`hc-input min-h-[46px] w-full rounded-xl border bg-slate-50 py-2.5 pr-4 pl-9 text-lg font-bold text-slate-900 tabular-nums transition-colors focus:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  validation.errors.amount
                    ? 'border-red-700 bg-red-50/40'
                    : 'border-slate-300'
                }`}
              />
            </div>

            {/* Quick Amount Presets */}
            <div
              role="group"
              aria-label="Quick loan amount presets"
              className="mt-3 flex flex-wrap gap-2"
            >
              {presets.map((preset) => {
                const isSelected = amount === preset.value
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAmount(preset.value)}
                    className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                      isSelected
                        ? 'hc-btn-active border-emerald-700 bg-emerald-700 text-white'
                        : 'hc-btn-secondary border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex min-h-[44px] items-center">
              <input
                type="range"
                min={EMI_LIMITS.minAmount}
                max={10_000_000}
                step={EMI_LIMITS.amountStep}
                value={Math.min(10_000_000, sliderAmountValue)}
                onChange={(event) => setAmount(event.target.value)}
                aria-label="Loan amount slider"
                aria-valuetext={formatCurrency(
                  Math.min(10_000_000, sliderAmountValue),
                  currency,
                  0,
                )}
                className="emi-slider h-2 w-full rounded-lg bg-slate-200 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
              />
            </div>

            <p
              id={amountHintId}
              className="flex justify-between text-xs font-medium text-slate-600 hc-muted"
            >
              <span>Min: {formatCurrency(EMI_LIMITS.minAmount, currency, 0)}</span>
              <span>Max: {formatCurrency(EMI_LIMITS.maxAmount, currency, 0)}</span>
            </p>

            {validation.errors.amount && (
              <p
                id={amountErrorId}
                role="alert"
                className="hc-error mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
              >
                <FaExclamationCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validation.errors.amount}</span>
              </p>
            )}
          </div>

          {/* 2. Annual Interest Rate */}
          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={rateId}
                className="flex items-center gap-2 text-sm font-bold text-slate-900 hc-muted"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 hc-btn-active">
                  <FaPercent className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Annual Interest Rate (% p.a.)
              </label>

              <span className="hc-surface-alt rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-900 tabular-nums hc-accent-text">
                {validation.errors.annualRate ? 'Invalid' : `${sliderRateValue}% p.a.`}
              </span>
            </div>

            <div className="relative mt-3 flex items-center">
              <input
                ref={rateInputRef}
                id={rateId}
                name="annualRate"
                type="text"
                inputMode="decimal"
                value={annualRate}
                onChange={(event) => setAnnualRate(event.target.value)}
                aria-invalid={Boolean(validation.errors.annualRate)}
                aria-describedby={rateDescribedBy}
                className={`hc-input min-h-[46px] w-full rounded-xl border bg-slate-50 py-2.5 pr-10 pl-4 text-lg font-bold text-slate-900 tabular-nums transition-colors focus:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  validation.errors.annualRate
                    ? 'border-red-700 bg-red-50/40'
                    : 'border-slate-300'
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 text-base font-bold text-slate-700 hc-muted"
              >
                %
              </span>
            </div>

            <div className="mt-2 flex min-h-[44px] items-center">
              <input
                type="range"
                min={EMI_LIMITS.minRate}
                max={EMI_LIMITS.maxRate}
                step={EMI_LIMITS.rateStep}
                value={sliderRateValue}
                onChange={(event) => setAnnualRate(event.target.value)}
                aria-label="Annual interest rate slider"
                aria-valuetext={`${sliderRateValue} percent per year`}
                className="emi-slider h-2 w-full rounded-lg bg-slate-200 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
              />
            </div>

            <p
              id={rateHintId}
              className="flex justify-between text-xs font-medium text-slate-600 hc-muted"
            >
              <span>Min: {EMI_LIMITS.minRate}%</span>
              <span>Max: {EMI_LIMITS.maxRate}%</span>
            </p>

            {validation.errors.annualRate && (
              <p
                id={rateErrorId}
                role="alert"
                className="hc-error mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
              >
                <FaExclamationCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validation.errors.annualRate}</span>
              </p>
            )}
          </div>

          {/* 3. Loan Tenure */}
          <div className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={tenureId}
                className="flex items-center gap-2 text-sm font-bold text-slate-900 hc-muted"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 hc-btn-active">
                  <FaCalendarAlt className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                Loan Tenure
              </label>

              <div
                role="group"
                aria-label="Loan tenure unit"
                className="inline-flex rounded-full border border-slate-300 bg-slate-100 p-0.5 hc-surface"
              >
                {['years', 'months'].map((unit) => {
                  const selected = tenureUnit === unit
                  return (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleTenureUnitChange(unit)}
                      className={`min-h-[44px] rounded-full px-4 py-1.5 text-xs font-bold capitalize transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        selected
                          ? 'hc-btn-active bg-slate-900 text-white shadow-xs'
                          : 'hc-btn-secondary text-slate-800 hover:bg-white'
                      }`}
                    >
                      {unit}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="relative mt-3 flex items-center">
              <input
                ref={tenureInputRef}
                id={tenureId}
                name="tenure"
                type="text"
                inputMode="numeric"
                value={tenure}
                onChange={(event) => setTenure(event.target.value)}
                aria-invalid={Boolean(validation.errors.tenure)}
                aria-describedby={tenureDescribedBy}
                className={`hc-input min-h-[46px] w-full rounded-xl border bg-slate-50 py-2.5 pr-20 pl-4 text-lg font-bold text-slate-900 tabular-nums transition-colors focus:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  validation.errors.tenure
                    ? 'border-red-700 bg-red-50/40'
                    : 'border-slate-300'
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 text-sm font-bold capitalize text-slate-700 hc-muted"
              >
                {tenureUnit}
              </span>
            </div>

            <div className="mt-2 flex min-h-[44px] items-center">
              <input
                type="range"
                min={minTenure}
                max={maxTenure}
                step={1}
                value={sliderTenureValue}
                onChange={(event) => setTenure(event.target.value)}
                aria-label="Loan tenure slider"
                aria-valuetext={`${sliderTenureValue} ${tenureUnit}`}
                className="emi-slider h-2 w-full rounded-lg bg-slate-200 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
              />
            </div>

            <p
              id={tenureHintId}
              className="flex justify-between text-xs font-medium text-slate-600 hc-muted"
            >
              <span>
                Min: {minTenure} {tenureUnit}
              </span>
              <span>
                Max: {maxTenure} {tenureUnit} (whole numbers)
              </span>
            </p>

            {validation.errors.tenure && (
              <p
                id={tenureErrorId}
                role="alert"
                className="hc-error mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800"
              >
                <FaExclamationCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validation.errors.tenure}</span>
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="hc-btn-primary inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:flex-initial"
            >
              <FaCheckCircle className="h-4 w-4" aria-hidden="true" />
              Calculate EMI
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="hc-btn-secondary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <FaUndo className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </form>

        {/* Right Pane: Dark Financial Summary Dashboard */}
        <section
          id="emi-results"
          aria-labelledby={resultsHeadingId}
          className="hc-dark-panel flex flex-col justify-between bg-slate-900 p-6 text-white sm:p-8 lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between">
              <h2
                id={resultsHeadingId}
                className="flex items-center gap-2 text-sm font-extrabold tracking-wider text-emerald-300 uppercase hc-accent-text"
              >
                <FaWallet className="h-4 w-4" aria-hidden="true" />
                Repayment Summary
              </h2>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-200 hc-surface">
                {CURRENCIES[currency].code}
              </span>
            </div>

            {breakdown ? (
              <div className="mt-5 space-y-6">
                {/* Hero Monthly EMI */}
                <div>
                  <p className="text-xs font-semibold tracking-wider text-slate-300 uppercase hc-muted">
                    Monthly EMI
                  </p>
                  <output
                    htmlFor={`${amountId} ${rateId} ${tenureId}`}
                    className="mt-1 block text-4xl font-extrabold tracking-tight text-white tabular-nums hc-accent-text"
                  >
                    {formatCurrency(breakdown.monthlyEmi, currency)}
                  </output>
                  <p className="mt-1 text-xs font-medium text-slate-300 hc-muted">
                    Payable over {breakdown.tenureMonths} monthly installments
                  </p>
                </div>

                {/* SVG Donut Chart */}
                <DonutChart
                  principalPercentage={breakdown.principalPercentage}
                  interestPercentage={breakdown.interestPercentage}
                />

                {/* Key Metrics Cards */}
                <dl className="space-y-3">
                  <div className="hc-surface-alt flex items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-800/80 px-4 py-3.5">
                    <dt className="flex items-center gap-2.5 text-sm font-semibold text-slate-200 hc-muted">
                      <span
                        aria-hidden="true"
                        className="hc-bar-principal inline-block h-3 w-3 rounded-full bg-emerald-500"
                      />
                      Principal ({breakdown.principalPercentage.toFixed(1)}%)
                    </dt>
                    <dd className="text-base font-extrabold text-white tabular-nums hc-muted">
                      {formatCurrency(breakdown.principalAmount, currency)}
                    </dd>
                  </div>

                  <div className="hc-surface-alt flex items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-800/80 px-4 py-3.5">
                    <dt className="flex items-center gap-2.5 text-sm font-semibold text-slate-200 hc-muted">
                      <span
                        aria-hidden="true"
                        className="hc-bar-interest inline-block h-3 w-3 rounded-full bg-amber-500"
                      />
                      <span className="flex items-center gap-1.5">
                        <FaCoins className="h-3.5 w-3.5 text-amber-400 hc-accent-text" aria-hidden="true" />
                        Total Interest ({breakdown.interestPercentage.toFixed(1)}%)
                      </span>
                    </dt>
                    <dd className="text-base font-extrabold text-amber-300 tabular-nums hc-accent-text">
                      {formatCurrency(breakdown.totalInterest, currency)}
                    </dd>
                  </div>

                  <div className="hc-surface-alt flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/60 px-4 py-3.5">
                    <dt className="text-sm font-bold text-emerald-200 hc-muted">
                      Total Payment
                    </dt>
                    <dd className="text-lg font-extrabold text-white tabular-nums hc-muted">
                      {formatCurrency(breakdown.totalPayment, currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div
                role="status"
                className="hc-error mt-6 rounded-2xl border border-red-400/50 bg-red-950/70 p-4 text-sm font-semibold text-red-100"
              >
                <p className="flex items-start gap-2.5">
                  <FaExclamationCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Please enter valid loan amount, interest rate, and tenure
                    values to view your monthly EMI and total interest.
                  </span>
                </p>
              </div>
            )}
          </div>

          <p className="mt-6 border-t border-slate-800 pt-4 text-xs text-slate-300 hc-muted">
            Formula: EMI = P &times; r &times; (1 + r)<sup>n</sup> / ((1 + r)
            <sup>n</sup> &minus; 1), where r is the monthly rate.
          </p>
        </section>
      </div>

      {/* Polite live region for form submission/reset announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>
    </section>
  )
}
