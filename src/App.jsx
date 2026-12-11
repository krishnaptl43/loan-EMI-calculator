import { LoanEmiCalculator } from './components/LoanEmiCalculator'

export function App() {
  return (
    <>
      <a href="#main-calculator" className="skip-link">
        Skip to loan EMI calculator
      </a>
      <main
        id="main-calculator"
        className="min-h-screen bg-gradient-to-br from-emerald-50 via-slate-100 to-teal-50 px-4 py-8 sm:px-6 lg:px-8"
      >
        <LoanEmiCalculator />
      </main>
    </>
  )
}

export default App
