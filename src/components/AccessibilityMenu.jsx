import { useEffect, useId, useRef, useState } from 'react'
import {
  FaAdjust,
  FaBullseye,
  FaPauseCircle,
  FaTextHeight,
  FaTimes,
  FaUndo,
  FaUniversalAccess,
} from 'react-icons/fa'

const TEXT_SIZE_OPTIONS = [
  { value: 'normal', label: 'Default' },
  { value: 'large', label: 'Large' },
  { value: 'xlarge', label: 'XL' },
]

export function AccessibilityMenu({ preferences, onChange, onReset }) {
  const [isOpen, setIsOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const buttonRef = useRef(null)
  const panelRef = useRef(null)
  const panelId = useId()
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    const handlePointerDown = (event) => {
      const target = event.target
      if (
        target &&
        !panelRef.current?.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [isOpen])

  const activeCount =
    Number(preferences.highContrast) +
    Number(preferences.textSize !== 'normal') +
    Number(preferences.reduceMotion) +
    Number(preferences.enhancedFocus)

  const toggleHighContrast = () => {
    const nextValue = !preferences.highContrast
    onChange({ ...preferences, highContrast: nextValue })
    setAnnouncement(
      nextValue ? 'High contrast mode enabled.' : 'High contrast mode disabled.',
    )
  }

  const toggleReduceMotion = () => {
    const nextValue = !preferences.reduceMotion
    onChange({ ...preferences, reduceMotion: nextValue })
    setAnnouncement(
      nextValue ? 'Reduced motion enabled.' : 'Reduced motion disabled.',
    )
  }

  const toggleEnhancedFocus = () => {
    const nextValue = !preferences.enhancedFocus
    onChange({ ...preferences, enhancedFocus: nextValue })
    setAnnouncement(
      nextValue
        ? 'Enhanced focus outlines enabled.'
        : 'Enhanced focus outlines disabled.',
    )
  }

  const handleTextSize = (size) => {
    onChange({ ...preferences, textSize: size })
    setAnnouncement(`Text size set to ${size}.`)
  }

  const handleReset = () => {
    onReset()
    setAnnouncement('Accessibility preferences reset to default.')
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((prev) => !prev)}
        className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        <FaUniversalAccess
          className="h-5 w-5 text-emerald-700 hc-accent-text"
          aria-hidden="true"
        />
        <span>Accessibility</span>
        {activeCount > 0 && (
          <span
            className="inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-emerald-700 px-1.5 py-0.5 text-xs font-bold text-white hc-btn-active"
            aria-label={`${activeCount} active preferences`}
          >
            {activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="hc-surface absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-300 bg-white p-4 text-left shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2
              id={titleId}
              className="flex items-center gap-2 text-base font-bold text-slate-900 hc-muted"
            >
              <FaUniversalAccess
                className="h-4 w-4 text-emerald-700 hc-accent-text"
                aria-hidden="true"
              />
              Accessibility Options
            </h2>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                buttonRef.current?.focus()
              }}
              aria-label="Close accessibility options"
              className="hc-btn-secondary inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-transparent text-slate-700 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <FaTimes className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3">
            {/* High Contrast Toggle */}
            <button
              type="button"
              aria-pressed={preferences.highContrast}
              onClick={toggleHighContrast}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                preferences.highContrast
                  ? 'hc-btn-active border-emerald-700 bg-emerald-700 text-white'
                  : 'hc-btn-secondary border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <FaAdjust className="h-4 w-4" aria-hidden="true" />
                High Contrast Mode
              </span>
              <span className="text-xs font-bold uppercase">
                {preferences.highContrast ? 'On' : 'Off'}
              </span>
            </button>

            {/* Text Size Selector */}
            <div className="hc-surface-alt rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 hc-muted">
                <FaTextHeight className="h-4 w-4" aria-hidden="true" />
                <span>Text Size</span>
              </div>
              <div
                role="group"
                aria-label="Text size"
                className="grid grid-cols-3 gap-1.5"
              >
                {TEXT_SIZE_OPTIONS.map((option) => {
                  const selected = preferences.textSize === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleTextSize(option.value)}
                      className={`min-h-[44px] rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        selected
                          ? 'hc-btn-active border-emerald-700 bg-emerald-700 text-white'
                          : 'hc-btn-secondary border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Reduce Motion Toggle */}
            <button
              type="button"
              aria-pressed={preferences.reduceMotion}
              onClick={toggleReduceMotion}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                preferences.reduceMotion
                  ? 'hc-btn-active border-emerald-700 bg-emerald-700 text-white'
                  : 'hc-btn-secondary border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <FaPauseCircle className="h-4 w-4" aria-hidden="true" />
                Reduce Motion
              </span>
              <span className="text-xs font-bold uppercase">
                {preferences.reduceMotion ? 'On' : 'Off'}
              </span>
            </button>

            {/* Enhanced Focus Outlines Toggle */}
            <button
              type="button"
              aria-pressed={preferences.enhancedFocus}
              onClick={toggleEnhancedFocus}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                preferences.enhancedFocus
                  ? 'hc-btn-active border-emerald-700 bg-emerald-700 text-white'
                  : 'hc-btn-secondary border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <FaBullseye className="h-4 w-4" aria-hidden="true" />
                Enhanced Focus Ring
              </span>
              <span className="text-xs font-bold uppercase">
                {preferences.enhancedFocus ? 'On' : 'Off'}
              </span>
            </button>

            {/* Reset Accessibility Preferences */}
            <button
              type="button"
              onClick={handleReset}
              className="hc-btn-secondary flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <FaUndo className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Accessibility Settings
            </button>
          </div>
        </div>
      )}

      {/* Screen reader status announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  )
}
