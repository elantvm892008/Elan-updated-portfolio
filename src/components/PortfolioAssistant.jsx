import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { askPortfolioAssistant, STARTER_PROMPTS, TOUR_STEPS } from '../utils/portfolioAI'

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: "Hello! I'm Ella, Elan's portfolio assistant. Ask me about his 5 AI/ML projects, 14 certificates, skills, or start the guided tour anytime.",
  actions: [{ label: 'Start Guided Tour', type: 'tour', value: 'start' }]
}

function pickEllaVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, isNatural: false }
  }
  const voices = window.speechSynthesis.getVoices() || []
  const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'))
  const pool = enVoices.length > 0 ? enVoices : voices

  const isMale = (name) =>
    /\b(david|mark|george|guy|andrew|brian|ryan|daniel|alex|fred|rishi|prabhat|james|richard|male)\b/i.test(
      name
    )

  const femalePool = pool.filter((v) => !isMale(v.name))
  const searchPool = femalePool.length > 0 ? femalePool : pool

  const naturalHints = [
    'ava',
    'emma',
    'aria',
    'jenny',
    'sonia',
    'natasha',
    'libby',
    'michelle',
    'neerja',
    'google us english',
    'google uk english female',
    'samantha',
    'zoe',
    'karen',
    'tessa'
  ]

  for (const hint of naturalHints) {
    const onlineMatch = searchPool.find(
      (v) => v.name.toLowerCase().includes(hint) && v.name.toLowerCase().includes('natural')
    )
    if (onlineMatch) return { voice: onlineMatch, isNatural: true }
  }

  for (const hint of naturalHints) {
    const match = searchPool.find((v) => v.name.toLowerCase().includes(hint))
    if (match) return { voice: match, isNatural: true }
  }

  const classicHints = ['zira', 'hazel', 'heera', 'susan', 'linda', 'female']
  for (const hint of classicHints) {
    const match = searchPool.find((v) => v.name.toLowerCase().includes(hint))
    if (match) return { voice: match, isNatural: false }
  }

  return { voice: searchPool[0] || null, isNatural: false }
}

export default function PortfolioAssistant({
  readyForIntro,
  reducedMotion,
  isTabHidden,
  hideTrigger,
  onNavigate,
  onScrollRatio,
  onOpenProject,
  onOpenCertificate,
  onOpenCV,
  onSelectCertificateIndex,
  onSetTheme
}) {
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [mode, setMode] = useState('local')

  // Ella Guided Tour state
  const [tourActive, setTourActive] = useState(false)
  const [tourPaused, setTourPaused] = useState(false)
  const [tourStepIdx, setTourStepIdx] = useState(0)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [voiceBlocked, setVoiceBlocked] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  const autoStartedRef = useRef(false)
  const timerRef = useRef(null)
  const fallbackTimerRef = useRef(null)
  const startupCheckRef = useRef(null)
  const utterRef = useRef(null)
  const speechSeqRef = useRef(0)
  const voiceUnlockRef = useRef(false)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  const clearTourTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }
    if (startupCheckRef.current) {
      clearTimeout(startupCheckRef.current)
      startupCheckRef.current = null
    }
  }, [])

  const stopSpeech = useCallback(() => {
    speechSeqRef.current += 1
    utterRef.current = null
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore speech cleanup errors
      }
    }
    setIsSpeaking(false)
  }, [])

  // Preload browser speech voices once available
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined
    window.speechSynthesis.getVoices()
    const onVoices = () => window.speechSynthesis.getVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoices)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices)
  }, [])

  const speakLine = useCallback(
    (text, { onStart, onFinish, onBlocked } = {}) => {
      clearTourTimers()
      stopSpeech()
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return false
      }

      const seq = speechSeqRef.current

      try {
        const utter = new SpeechSynthesisUtterance(text)
        utterRef.current = utter

        const { voice, isNatural } = pickEllaVoice()
        if (voice) utter.voice = voice
        // Expressive, warm, youthful feminine tone
        utter.pitch = isNatural ? 1.16 : 1.24
        utter.rate = isNatural ? 0.98 : 0.99
        utter.volume = 1.0

        let settled = false
        let started = false

        utter.onstart = () => {
          if (seq !== speechSeqRef.current) return
          started = true
          setIsSpeaking(true)
          setVoiceBlocked(false)
          onStart?.()
        }

        utter.onend = () => {
          if (seq !== speechSeqRef.current) return
          utterRef.current = null
          setIsSpeaking(false)
          if (!settled) {
            settled = true
            onFinish?.()
          }
        }

        utter.onerror = (ev) => {
          if (seq !== speechSeqRef.current) return
          utterRef.current = null
          setIsSpeaking(false)
          if (ev?.error === 'not-allowed') {
            setVoiceBlocked(true)
            onBlocked?.()
          }
        }

        // Small delay after cancel() avoids Chromium skipping the first utterance
        setTimeout(() => {
          if (seq !== speechSeqRef.current) return
          try {
            window.speechSynthesis.speak(utter)
          } catch {
            setVoiceBlocked(true)
            onBlocked?.()
          }
        }, 40)

        // Detect browsers that silently ignore pre-interaction speechSynthesis.speak()
        startupCheckRef.current = setTimeout(() => {
          if (seq !== speechSeqRef.current) return
          if (!started && !window.speechSynthesis.speaking) {
            setVoiceBlocked(true)
            onBlocked?.()
          }
        }, 850)

        return true
      } catch {
        setVoiceBlocked(true)
        onBlocked?.()
        return false
      }
    },
    [clearTourTimers, stopSpeech, voiceEnabled]
  )

  // Auto-launch Ella guided tour shortly after hero finishes revealing on page open
  useEffect(() => {
    if (!readyForIntro || reducedMotion || autoStartedRef.current) return undefined
    autoStartedRef.current = true
    const t = setTimeout(() => {
      if (!isTabHidden) {
        setTourStepIdx(0)
        setTourPaused(false)
        setTourActive(true)
      }
    }, 650)
    return () => clearTimeout(t)
  }, [readyForIntro, reducedMotion, isTabHidden])

  // If browser blocked initial unmuted speech before a gesture, unlock voice on first click/tap
  useEffect(() => {
    if (!tourActive || !voiceBlocked || !voiceEnabled || voiceUnlockRef.current) return undefined
    const unlock = () => {
      if (voiceUnlockRef.current) return
      voiceUnlockRef.current = true
      setVoiceBlocked(false)
    }
    window.addEventListener('pointerdown', unlock, { once: true, passive: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [tourActive, voiceBlocked, voiceEnabled])

  // Pause tour immediately if visitor manually wheels/touches or switches tabs
  useEffect(() => {
    if (isTabHidden) {
      stopSpeech()
      clearTourTimers()
      if (tourActive) setTourPaused(true)
    }
  }, [isTabHidden, tourActive, stopSpeech, clearTourTimers])

  useEffect(() => {
    if (!tourActive || tourPaused) return undefined
    const onManualScrollIntent = (e) => {
      if (e.target?.closest?.('.ella-hud, .ai-drawer')) return
      setTourPaused(true)
      stopSpeech()
      clearTourTimers()
    }
    window.addEventListener('wheel', onManualScrollIntent, { passive: true })
    window.addEventListener('touchmove', onManualScrollIntent, { passive: true })
    return () => {
      window.removeEventListener('wheel', onManualScrollIntent)
      window.removeEventListener('touchmove', onManualScrollIntent)
    }
  }, [tourActive, tourPaused, stopSpeech, clearTourTimers])

  // Run current tour step: wait for FULL sentence speech completion before moving on
  useEffect(() => {
    clearTourTimers()
    if (!tourActive || tourPaused || isTabHidden) {
      stopSpeech()
      return undefined
    }

    const step = TOUR_STEPS[tourStepIdx]
    if (!step) {
      setTourActive(false)
      stopSpeech()
      return undefined
    }

    if (!(tourStepIdx === 0 && window.scrollY < 40)) {
      onScrollRatio?.(step.ratio)
    }
    if (step.certIndex !== undefined) {
      onSelectCertificateIndex?.(step.certIndex)
    }

    const advance = () => {
      clearTourTimers()
      if (tourStepIdx < TOUR_STEPS.length - 1) {
        setTourStepIdx((i) => i + 1)
      } else {
        setTourPaused(true)
        stopSpeech()
      }
    }

    const readingDuration = Math.max(step.durationMs, step.text.length * 64 + 1800)

    if (voiceEnabled && !voiceBlocked) {
      // Generous watchdog only for OS speech hangs; normal advance waits strictly for utter.onend
      fallbackTimerRef.current = setTimeout(
        advance,
        Math.max(22000, step.text.length * 145)
      )

      const ok = speakLine(step.text, {
        onFinish: () => {
          timerRef.current = setTimeout(advance, 950)
        },
        onBlocked: () => {
          if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)
          fallbackTimerRef.current = setTimeout(advance, readingDuration)
        }
      })

      if (!ok) {
        if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)
        fallbackTimerRef.current = setTimeout(advance, readingDuration)
      }
    } else {
      stopSpeech()
      fallbackTimerRef.current = setTimeout(advance, readingDuration)
    }

    return () => {
      clearTourTimers()
    }
  }, [
    tourActive,
    tourPaused,
    tourStepIdx,
    voiceEnabled,
    voiceBlocked,
    isTabHidden,
    onScrollRatio,
    onSelectCertificateIndex,
    speakLine,
    stopSpeech,
    clearTourTimers
  ])

  // Clean up speech on unmount or page close
  useEffect(() => {
    const onUnload = () => stopSpeech()
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      clearTourTimers()
      stopSpeech()
    }
  }, [stopSpeech, clearTourTimers])

  useEffect(() => {
    if (!chatOpen) return undefined
    const timer = setTimeout(() => inputRef.current?.focus(), 60)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setChatOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [chatOpen])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, thinking, chatOpen])

  const startTour = useCallback(
    (fromIndex = 0) => {
      clearTourTimers()
      stopSpeech()
      setChatOpen(false)
      setTourStepIdx(fromIndex)
      setTourPaused(false)
      setTourActive(true)
    },
    [clearTourTimers, stopSpeech]
  )

  const submitQuery = async (rawText) => {
    const text = rawText.trim()
    if (!text || thinking) return

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')
    setThinking(true)

    const result = await askPortfolioAssistant(nextHistory)
    setMode(result.mode)
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: result.reply,
        actions: result.actions || []
      }
    ])
    setThinking(false)

    if (voiceEnabled && !voiceBlocked) {
      speakLine(result.reply)
    }
  }

  const runAction = (action) => {
    if (!action) return
    if (action.type === 'tour') {
      startTour(0)
    } else if (action.type === 'section') {
      setTourPaused(true)
      stopSpeech()
      onNavigate?.(action.value)
      if (window.innerWidth < 768) setChatOpen(false)
    } else if (action.type === 'project') {
      setTourPaused(true)
      stopSpeech()
      onOpenProject?.(action.value)
    } else if (action.type === 'cert') {
      setTourPaused(true)
      stopSpeech()
      onOpenCertificate?.(action.value)
    } else if (action.type === 'cv') {
      setTourPaused(true)
      stopSpeech()
      onOpenCV?.()
    } else if (action.type === 'download' && action.value?.url) {
      const a = document.createElement('a')
      a.href = action.value.url
      a.download = action.value.name || 'Elanchezhiyan_V_CV.pdf'
      document.body.appendChild(a)
      a.click()
      a.remove()
    } else if (action.type === 'theme') {
      onSetTheme?.(action.value)
    } else if (action.type === 'url') {
      window.open(action.value, '_blank', 'noopener,noreferrer')
    }
  }

  const currentStep = TOUR_STEPS[tourStepIdx] || TOUR_STEPS[0]

  return (
    <>
      {/* Ella Guided Narrator HUD (Subtitles + Auto-Scroll + Voice Controls) */}
      {tourActive && !chatOpen && !hideTrigger && (
        <section
          className="ella-hud"
          aria-label="Ella portfolio guided narrator"
          aria-live="polite"
        >
          <div className="ella-hud__top">
            <div className="ella-hud__id">
              <span className={`ella-wave ${isSpeaking && !tourPaused ? 'is-active' : ''}`} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <strong>Ella</strong>
              <small>
                {tourStepIdx + 1}/{TOUR_STEPS.length} · {currentStep.label}
              </small>
            </div>

            <div className="ella-hud__controls">
              {voiceBlocked && voiceEnabled && (
                <button
                  type="button"
                  className="ella-voice-unlock"
                  onClick={() => {
                    voiceUnlockRef.current = true
                    setVoiceBlocked(false)
                    setTourPaused(false)
                  }}
                >
                  <Volume2 size={12} /> Enable Voice
                </button>
              )}
              <button
                type="button"
                aria-label="Previous tour stop"
                onClick={() => {
                  setTourPaused(false)
                  setTourStepIdx((i) => Math.max(0, i - 1))
                }}
                disabled={tourStepIdx === 0}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                aria-label={tourPaused ? 'Resume Ella tour' : 'Pause Ella tour'}
                onClick={() => {
                  if (tourPaused) {
                    if (tourStepIdx >= TOUR_STEPS.length - 1) setTourStepIdx(0)
                    setTourPaused(false)
                  } else {
                    setTourPaused(true)
                    stopSpeech()
                    clearTourTimers()
                  }
                }}
              >
                {tourPaused ? <Play size={13} /> : <Pause size={13} />}
              </button>
              <button
                type="button"
                aria-label="Next tour stop"
                onClick={() => {
                  setTourPaused(false)
                  setTourStepIdx((i) => (i + 1) % TOUR_STEPS.length)
                }}
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                aria-label={voiceEnabled ? 'Mute Ella voice' : 'Unmute Ella voice'}
                onClick={() => {
                  if (voiceEnabled) {
                    setVoiceEnabled(false)
                    stopSpeech()
                  } else {
                    setVoiceEnabled(true)
                    setVoiceBlocked(false)
                  }
                }}
              >
                {voiceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
              <button
                type="button"
                className="ella-ask-btn"
                onClick={() => {
                  setTourPaused(true)
                  stopSpeech()
                  setChatOpen(true)
                }}
              >
                Ask Ella
              </button>
              <button
                type="button"
                aria-label="Close Ella tour"
                onClick={() => {
                  setTourActive(false)
                  setTourPaused(false)
                  stopSpeech()
                  clearTourTimers()
                }}
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <p className="ella-hud__caption">{currentStep.text}</p>
        </section>
      )}

      {/* Compact Ella Dock when tour is closed */}
      {!tourActive && !chatOpen && !hideTrigger && (
        <div className="ai-fab-group">
          <button
            type="button"
            className="ai-fab ai-fab--secondary"
            aria-label="Start Ella guided portfolio tour"
            onClick={() => startTour(0)}
          >
            <Play size={13} />
            <span>Tour</span>
          </button>
          <button
            type="button"
            className="ai-fab"
            aria-label="Ask Ella AI assistant"
            onClick={() => setChatOpen(true)}
          >
            <Sparkles size={15} />
            <span>Ask Ella</span>
          </button>
        </div>
      )}

      {chatOpen && (
        <aside
          className="ai-drawer"
          role="dialog"
          aria-modal="false"
          aria-label="Ella AI Portfolio Assistant"
        >
          <div className="ai-drawer__head">
            <div className="ai-drawer__title">
              <Sparkles size={14} className="ai-drawer__spark" />
              <div>
                <strong>Ella · AI Guide</strong>
                <span>{mode === 'gemini' ? 'Gemini Live' : 'Portfolio Assistant'}</span>
              </div>
            </div>

            <div className="ai-drawer__controls">
              <button
                type="button"
                aria-label="Start Ella guided tour"
                title="Start guided tour"
                onClick={() => startTour(0)}
              >
                <Play size={13} />
              </button>
              <button
                type="button"
                aria-label={voiceEnabled ? 'Mute voice' : 'Unmute voice'}
                title={voiceEnabled ? 'Mute voice' : 'Unmute voice'}
                onClick={() => {
                  if (voiceEnabled) {
                    setVoiceEnabled(false)
                    stopSpeech()
                  } else {
                    setVoiceEnabled(true)
                    setVoiceBlocked(false)
                  }
                }}
              >
                {voiceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
              <button
                type="button"
                aria-label="Reset conversation"
                title="Reset conversation"
                onClick={() => {
                  stopSpeech()
                  setMessages([INITIAL_MESSAGE])
                  setMode('local')
                }}
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                aria-label="Close Ella assistant"
                onClick={() => {
                  stopSpeech()
                  setChatOpen(false)
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div ref={listRef} className="ai-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`ai-msg ai-msg--${msg.role}`}>
                <div className="ai-bubble">{msg.text}</div>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="ai-actions">
                    {msg.actions.map((act, idx) => (
                      <button
                        key={`${act.label}-${idx}`}
                        type="button"
                        onClick={() => runAction(act)}
                      >
                        {act.label} <ArrowUpRight size={12} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {thinking && (
              <div className="ai-msg ai-msg--assistant">
                <div className="ai-bubble ai-bubble--typing">Ella is thinking…</div>
              </div>
            )}
          </div>

          {messages.length <= 2 && (
            <div className="ai-prompts" aria-label="Suggested questions">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitQuery(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            className="ai-input-row"
            onSubmit={(e) => {
              e.preventDefault()
              submitQuery(input)
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              placeholder="Ask Ella about Elan's portfolio…"
              aria-label="Ask Ella a question"
              maxLength={400}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" aria-label="Send message" disabled={!input.trim() || thinking}>
              <Send size={14} />
            </button>
          </form>
        </aside>
      )}
    </>
  )
}
