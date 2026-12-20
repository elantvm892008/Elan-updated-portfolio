import React, { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Download,
  FileText,
  Github,
  Instagram,
  Linkedin,
  Mail,
  Menu,
  Moon,
  Phone,
  Sun,
  X
} from 'lucide-react'
import Universe from './components/Universe'
import Loader from './components/Loader'
import PortfolioAssistant from './components/PortfolioAssistant'
import PortraitParticles from './components/PortraitParticles'
import {
  certificateCategories,
  certificates,
  metrics,
  profile,
  projects,
  skillCategories,
  skills
} from './data'

function isWebGLAvailable() {
  if (typeof window === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

class CanvasBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: false }
  }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    if (this.state.error) return this.props.fallback
    return this.props.children
  }
}

function UniverseFallback({ heroName }) {
  return (
    <div className="universe-fallback" aria-hidden="true">
      <div className="universe-fallback__stars" />
      <div className="universe-fallback__mist" />
      <div className="universe-fallback__word">{heroName}</div>
    </div>
  )
}

const NAV_ITEMS = [
  ['Work', 'work'],
  ['Skills', 'skills'],
  ['Certificates', 'certificates'],
  ['Capabilities', 'highlights'],
  ['Contact', 'contact']
]

const SECTION_SCROLL = {
  home: 0,
  about: 0.12,
  work: 0.25,
  skills: 0.62,
  metrics: 0.74,
  certificates: 0.875,
  highlights: 0.945,
  contact: 1
}

const WORK_STOPS = [0.25, 0.32, 0.39, 0.46, 0.53]

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t)
}

function stageEnvelope(p, a, b, c, d) {
  if (p <= a || p >= d) return 0
  if (p < b) return clamp01((p - a) / Math.max(0.0001, b - a))
  if (p <= c) return 1
  return clamp01(1 - (p - c) / Math.max(0.0001, d - c))
}

export default function App() {
  const cameraTargetZRef = useRef(12)
  const cameraTargetXRef = useRef(0)
  const scrollVelocityRef = useRef(0)
  const lastScrollYRef = useRef(0)
  const pointer = useRef({ x: 0, y: 0 })
  const skillLabelRefs = useRef([])
  const metricLabelRefs = useRef([])
  const cursorDotRef = useRef(null)
  const cursorRingRef = useRef(null)
  const portraitStageRef = useRef(null)
  const portraitImgRef = useRef(null)

  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    return window.localStorage.getItem('elan-theme') === 'light' ? 'light' : 'dark'
  })
  const [loaded, setLoaded] = useState(false)
  const [smokeBurst, setSmokeBurst] = useState(false)
  const [portraitVisible, setPortraitVisible] = useState(false)
  const [scrollP, setScrollP] = useState(0)

  const [activeSkillCategory, setActiveSkillCategory] = useState(null)
  const [activeFocusCardIndex, setActiveFocusCardIndex] = useState(null)
  const [certCategory, setCertCategory] = useState('All')
  const [activeCertIdx, setActiveCertIdx] = useState(0)
  const [selectedCert, setSelectedCert] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [cvOpen, setCvOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [metricCounts, setMetricCounts] = useState(() => metrics.map((m) => m.value))
  const [ripples, setRipples] = useState([])

  const [webglReady] = useState(() => isWebGLAvailable())
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  )
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  )

  const hasUnverified = metrics.some((m) => m.needsReview)

  useEffect(() => {
    window.localStorage.setItem('elan-theme', theme)
    const bg = theme === 'light' ? '#f2eee5' : '#080807'
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.documentElement.style.background = bg
    document.body.style.background = bg
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) metaTheme.setAttribute('content', bg)
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = (e) => setReducedMotion(e.matches)
    mq.addEventListener('change', onMotion)

    const onResize = () => setIsMobile(window.innerWidth < 900)
    window.addEventListener('resize', onResize, { passive: true })

    const onVis = () => setIsTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)

    return () => {
      mq.removeEventListener('change', onMotion)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // Video intro choreography
  useEffect(() => {
    if (reducedMotion) {
      setLoaded(true)
      setPortraitVisible(true)
      return undefined
    }
    const loadTimer = setTimeout(() => setLoaded(true), 1250)
    const smokeTimer = setTimeout(() => setSmokeBurst(true), 3100)
    const portraitTimer = setTimeout(() => setPortraitVisible(true), 3600)
    return () => {
      clearTimeout(loadTimer)
      clearTimeout(smokeTimer)
      clearTimeout(portraitTimer)
    }
  }, [reducedMotion])

  // Custom damped golden halo cursor + click shockwave ripples on desktop
  useEffect(() => {
    if (isMobile || reducedMotion || isTabHidden) return undefined
    const finePointer = window.matchMedia('(pointer: fine)').matches
    if (!finePointer) return undefined

    let mx = window.innerWidth / 2
    let my = window.innerHeight / 2
    let rx = mx
    let ry = my
    let hovering = false
    let rafId

    const onMove = (e) => {
      mx = e.clientX
      my = e.clientY
      hovering = Boolean(e.target?.closest?.('button, a'))
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`
        cursorDotRef.current.style.opacity = '1'
      }
      if (cursorRingRef.current) {
        cursorRingRef.current.style.opacity = '1'
        cursorRingRef.current.classList.toggle('is-hovering', hovering)
      }
    }

    const onLeave = () => {
      if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0'
      if (cursorRingRef.current) cursorRingRef.current.style.opacity = '0'
    }

    const onClick = (e) => {
      const id = `${Date.now()}-${Math.random()}`
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }])
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id))
      }, 700)
    }

    const tick = () => {
      rx += (mx - rx) * 0.16
      ry += (my - ry) * 0.16
      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%)`
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onClick, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onClick)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [isMobile, reducedMotion, isTabHidden])

  // Continuous camera Z & X interpolation + scroll velocity calculation
  useEffect(() => {
    const stops = [
      { p: 0.0, z: 12, x: 0 },
      { p: 0.12, z: -26, x: 0 },
      { p: 0.25, z: -66, x: isMobile ? 0 : -0.32 },
      { p: 0.32, z: -94, x: isMobile ? 0 : 0.32 },
      { p: 0.39, z: -122, x: isMobile ? 0 : -0.32 },
      { p: 0.46, z: -150, x: isMobile ? 0 : 0.32 },
      { p: 0.53, z: -178, x: isMobile ? 0 : -0.32 },
      { p: 0.62, z: -214, x: 0 },
      { p: 0.74, z: -254, x: 0 },
      { p: 0.84, z: -290, x: isMobile ? 0 : 0.48 },
      { p: 0.875, z: -293, x: isMobile ? 0 : 0.48 },
      { p: 0.91, z: -296, x: isMobile ? 0 : 0.48 },
      { p: 0.945, z: -366, x: 0 },
      { p: 1.0, z: -408, x: 0 }
    ]

    const update = () => {
      const y = window.scrollY
      const deltaY = y - lastScrollYRef.current
      lastScrollYRef.current = y
      scrollVelocityRef.current = Math.max(-95, Math.min(95, deltaY))

      const vh = window.innerHeight || 1
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)
      const p = clamp01(y / maxScroll)
      setScrollP(p)

      let targetZ = stops[stops.length - 1].z
      let targetX = stops[stops.length - 1].x
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i]
        const b = stops[i + 1]
        if (p >= a.p && p <= b.p) {
          const t = (p - a.p) / (b.p - a.p)
          targetZ = lerp(a.z, b.z, t)
          targetX = lerp(a.x, b.x, t)
          break
        }
      }
      cameraTargetZRef.current = targetZ
      cameraTargetXRef.current = targetX
    }

    const onPointerMove = (e) => {
      if (isMobile || reducedMotion) return
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = -((e.clientY / window.innerHeight) * 2 - 1)
      pointer.current.x = nx
      pointer.current.y = ny
      if (portraitStageRef.current) {
        portraitStageRef.current.style.setProperty('--px', nx.toFixed(3))
        portraitStageRef.current.style.setProperty('--py', ny.toFixed(3))
      }
    }

    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    update()

    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [isMobile, reducedMotion])

  const metricsActive = scrollP > 0.7 && scrollP < 0.81

  useEffect(() => {
    if (!metricsActive || reducedMotion) return undefined
    const start = performance.now()
    let rafId
    const step = (now) => {
      const t = clamp01((now - start) / 950)
      const eased = 1 - Math.pow(1 - t, 3)
      setMetricCounts(metrics.map((m) => `${Math.round(m.num * eased)}${m.suffix}`))
      if (t < 1) rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [metricsActive, reducedMotion])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (selectedProject) setSelectedProject(null)
        if (selectedCert) setSelectedCert(null)
        if (cvOpen) setCvOpen(false)
        if (mobileMenuOpen) setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedProject, selectedCert, cvOpen, mobileMenuOpen])

  const scrollToRatio = (ratio) => {
    setMobileMenuOpen(false)
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    window.scrollTo({
      top: ratio * maxScroll,
      behavior: reducedMotion ? 'auto' : 'smooth'
    })
  }

  const scrollTo = (id) => scrollToRatio(SECTION_SCROLL[id] ?? 0)

  const onMagneticMove = (e) => {
    if (isMobile || reducedMotion) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const dx = ((e.clientX - r.left) / r.width - 0.5) * 10
    const dy = ((e.clientY - r.top) / r.height - 0.5) * 10
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
  }
  const onMagneticLeave = (e) => {
    e.currentTarget.style.transform = 'translate3d(0, 0, 0)'
  }

  const heroVis = 1 - clamp01((scrollP - 0.01) / 0.07)
  const aboutVis = stageEnvelope(scrollP, 0.07, 0.095, 0.19, 0.225)
  const workEnvelopes = WORK_STOPS.map((stop) =>
    stageEnvelope(scrollP, stop - 0.032, stop - 0.012, stop + 0.024, stop + 0.044)
  )
  const bestWorkIdx = workEnvelopes.reduce(
    (best, v, idx) => (v > workEnvelopes[best] ? idx : best),
    0
  )
  const workVis = workEnvelopes[bestWorkIdx]
  const activeProject = projects[bestWorkIdx]

  const skillsVis = stageEnvelope(scrollP, 0.57, 0.595, 0.675, 0.71)
  const metricsVis = stageEnvelope(scrollP, 0.695, 0.725, 0.785, 0.818)

  const certificatesVis = stageEnvelope(scrollP, 0.808, 0.83, 0.908, 0.932)
  const filteredCerts =
    certCategory === 'All'
      ? certificates
      : certificates.filter((c) => c.category === certCategory)
  const safeCertIdx = Math.min(activeCertIdx, Math.max(0, filteredCerts.length - 1))
  const activeCertificate = filteredCerts[safeCertIdx] || certificates[0]

  const highlightsVis = stageEnvelope(scrollP, 0.925, 0.94, 0.96, 0.978)
  const contactVis = stageEnvelope(scrollP, 0.975, 0.99, 1.01, 1.02)

  const chapterIndex =
    contactVis > 0.3
      ? '08'
      : highlightsVis > 0.3
      ? '07'
      : certificatesVis > 0.3
      ? '06'
      : metricsVis > 0.3
      ? '05'
      : skillsVis > 0.3
      ? '04'
      : workVis > 0.3
      ? '03'
      : aboutVis > 0.3
      ? '02'
      : '01'

  return (
    <main data-theme={theme} data-paused={isTabHidden ? 'true' : 'false'}>
      <Loader done={loaded} />

      {/* Desktop Custom Magnetic Halo Cursor + Click Shockwaves */}
      {!isMobile && !reducedMotion && (
        <>
          <div ref={cursorDotRef} className="cursor-dot" aria-hidden="true" />
          <div ref={cursorRingRef} className="cursor-ring" aria-hidden="true" />
          {ripples.map((r) => (
            <span
              key={r.id}
              className="click-shockwave"
              style={{ left: r.x, top: r.y }}
              aria-hidden="true"
            />
          ))}
        </>
      )}

      <div className="canvas-wrap">
        {webglReady ? (
          <CanvasBoundary fallback={<UniverseFallback heroName={profile.heroName} />}>
            <Canvas
              camera={{ position: [0, 0.18, 12], fov: 48 }}
              dpr={isMobile ? [1, 1.25] : [1, 1.5]}
              frameloop={isTabHidden ? 'never' : reducedMotion ? 'demand' : 'always'}
              gl={{ antialias: !isMobile, powerPreference: 'high-performance' }}
            >
              <Universe
                cameraTargetZRef={cameraTargetZRef}
                cameraTargetXRef={cameraTargetXRef}
                scrollVelocityRef={scrollVelocityRef}
                loaded={loaded}
                pointer={pointer}
                theme={theme}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
                skillLabelRefs={skillLabelRefs}
                metricLabelRefs={metricLabelRefs}
                activeSkillCategory={activeSkillCategory}
                skillCategories={skillCategories}
                activeFocusCardIndex={activeFocusCardIndex}
                activeCertificate={activeCertificate}
              />
            </Canvas>
          </CanvasBoundary>
        ) : (
          <UniverseFallback heroName={profile.heroName} />
        )}
      </div>

      {/* 3D-Projected Floating Skill Labels & Monolith Counter Readouts */}
      <div className="projected-layer" aria-hidden="true">
        {skills.map((skill, idx) => (
          <span
            key={skill}
            ref={(el) => (skillLabelRefs.current[idx] = el)}
            className="projected-skill"
            style={{ opacity: 0 }}
          >
            {skill}
          </span>
        ))}

        {metrics.map((m, idx) => (
          <div
            key={m.label}
            ref={(el) => (metricLabelRefs.current[idx] = el)}
            className="projected-metric"
            style={{ opacity: 0 }}
          >
            <strong>
              {metricCounts[idx]}
              {m.needsReview && <sup>*</sup>}
            </strong>
            <span>{m.label}</span>
          </div>
        ))}
      </div>

      <div className="grain" aria-hidden="true" />

      {/* Synapse-style Floating Glass Pill Navbar with Light / Dark Mode Switch */}
      <header className="pill-topbar-wrap">
        <div className="pill-topbar">
          <button
            className="pill-brand"
            type="button"
            aria-label="Scroll to top"
            onClick={() => scrollTo('home')}
            onPointerMove={onMagneticMove}
            onPointerLeave={onMagneticLeave}
          >
            ✦
          </button>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map(([label, id]) => (
              <button key={id} type="button" onClick={() => scrollTo(id)}>
                {label}
              </button>
            ))}
            <button type="button" onClick={() => setCvOpen(true)}>
              CV
            </button>
          </nav>

          <button
            type="button"
            className="theme-toggle"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onPointerMove={onMagneticMove}
            onPointerLeave={onMagneticLeave}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <a
            className="pill-cv-dl"
            href={profile.resume}
            download={profile.resumeDownloadName}
            aria-label="Download CV"
            title="Download CV (PDF)"
            onPointerMove={onMagneticMove}
            onPointerLeave={onMagneticLeave}
          >
            <Download size={14} />
            <span>CV</span>
          </a>

          <a
            className="pill-cta"
            href={profile.phoneHref}
            onPointerMove={onMagneticMove}
            onPointerLeave={onMagneticLeave}
          >
            {profile.phoneDisplay}
          </a>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <div className="chapter-hud" aria-hidden="true">
        <span>{chapterIndex}</span>
        <i />
        <span>08</span>
      </div>

      <div
        className={`mobile-drawer ${mobileMenuOpen ? 'mobile-drawer--open' : ''}`}
        aria-hidden={!mobileMenuOpen}
      >
        <nav aria-label="Mobile navigation">
          {NAV_ITEMS.map(([label, id], i) => (
            <button key={id} type="button" onClick={() => scrollTo(id)}>
              <span>0{i + 1}</span>
              {label}
            </button>
          ))}
          <a
            href={profile.resume}
            download={profile.resumeDownloadName}
            className="mobile-drawer__cv"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>06</span>
            Download CV <Download size={18} />
          </a>
        </nav>
      </div>

      <div className="scroll-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.max(0.02, scrollP)})` }} />
      </div>

      {/* FIXED CROSSFADING STAGES */}
      <div className="stages-viewport">
        {/* 01 — HERO (CLEAN PORTRAIT WITH NO BOX BELOW IT) */}
        <section
          className="stage stage--hero"
          style={{
            opacity: heroVis,
            pointerEvents: heroVis > 0.2 ? 'auto' : 'none'
          }}
        >
          <div
            className={`hero-smoke-reveal ${smokeBurst ? 'is-active' : ''}`}
            aria-hidden="true"
          >
            <span className="smoke-puff smoke-puff--1" />
            <span className="smoke-puff smoke-puff--2" />
          </div>

          <div
            ref={portraitStageRef}
            className={`hero-portrait-stage ${portraitVisible ? 'is-visible' : ''}`}
            style={{
              transform: `translate3d(-50%, ${(1 - heroVis) * 32}px, 0) scale(${0.95 + heroVis * 0.05})`
            }}
          >
            <div className="hero-portrait-rim" aria-hidden="true" />
            <div className="hero-portrait-halo hero-portrait-halo--outer" aria-hidden="true" />
            <div className="hero-portrait-halo hero-portrait-halo--inner" aria-hidden="true" />
            <div className="hero-portrait-parallax">
              <img
                ref={portraitImgRef}
                src={profile.portrait}
                alt={`${profile.name} — ${profile.role}`}
                className="hero-portrait-img"
              />
              <PortraitParticles
                src={profile.portrait}
                imgRef={portraitImgRef}
                loaded={loaded}
                portraitVisible={portraitVisible}
                heroVis={heroVis}
                theme={theme}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
                isTabHidden={isTabHidden}
              />
            </div>
          </div>

          <div className={`hero-bottom ${portraitVisible ? 'is-visible' : ''}`}>
            <p>
              <span className="hero-bottom__sub">{profile.cadetTitle.toUpperCase()}</span>
              <br />
              <strong>{profile.role}</strong>
            </p>

            <p className="hero-bottom__loc">
              <span>{profile.name.toUpperCase()}</span>
              <br />
              India — 2026
            </p>
          </div>
        </section>

        {/* 02 — ABOUT (CENTERED DEAD INSIDE HALO RING) */}
        <section
          className="stage stage--about"
          style={{
            opacity: aboutVis,
            filter: `blur(${((1 - aboutVis) * 8).toFixed(1)}px)`,
            transform: `translateY(${((1 - aboutVis) * 14).toFixed(1)}px)`,
            pointerEvents: aboutVis > 0.2 ? 'auto' : 'none'
          }}
        >
          <div className="intro-overlay">
            <h2>
              I design and engineer <i className="gold-shimmer">intelligent AI</i> projects —
              predictive models, NLP tools, and computer vision.
            </h2>
          </div>
        </section>

        {/* 03 — SELECTED WORK */}
        <section
          className="stage stage--work"
          style={{
            opacity: workVis,
            filter: `blur(${((1 - workVis) * 8).toFixed(1)}px)`,
            transform: `translateY(${((1 - workVis) * 14).toFixed(1)}px)`,
            pointerEvents: workVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div
            key={activeProject.number}
            className={`work-copy work-copy--animated ${
              bestWorkIdx % 2 === 0 ? 'work-copy--right' : 'work-copy--left'
            }`}
          >
            <div className="work-copy__meta stagger-1">
              <span className="eyebrow">(03) SELECTED WORK</span>
              <span className="work-counter">
                {activeProject.number} / 0{projects.length}
              </span>
            </div>

            <h2 className="stagger-2">{activeProject.title}</h2>
            <p className="stagger-3">{activeProject.description}</p>

            <div className="chips stagger-4">
              {activeProject.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            <div className="work-copy__actions stagger-5">
              <button
                type="button"
                className="outline-button"
                onClick={() => setSelectedProject(activeProject)}
                onPointerMove={onMagneticMove}
                onPointerLeave={onMagneticLeave}
              >
                Inspect Project <ArrowUpRight size={14} />
              </button>

              <div className="work-nav-cluster">
                <button
                  type="button"
                  className="mini-step-btn"
                  aria-label="Previous project"
                  onClick={() =>
                    scrollToRatio(WORK_STOPS[(bestWorkIdx - 1 + projects.length) % projects.length])
                  }
                >
                  <ArrowLeft size={13} />
                </button>
                <div className="work-dots" aria-label="Projects">
                  {projects.map((p, idx) => (
                    <button
                      key={p.number}
                      type="button"
                      aria-label={`Jump to ${p.title}`}
                      className={idx === bestWorkIdx ? 'is-active' : ''}
                      onClick={() => scrollToRatio(WORK_STOPS[idx])}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="mini-step-btn"
                  aria-label="Next project"
                  onClick={() => scrollToRatio(WORK_STOPS[(bestWorkIdx + 1) % projects.length])}
                >
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 04 — THE TOOLKIT */}
        <section
          className="stage stage--toolkit"
          style={{
            opacity: skillsVis,
            filter: `blur(${((1 - skillsVis) * 8).toFixed(1)}px)`,
            transform: `translateY(${((1 - skillsVis) * 14).toFixed(1)}px)`,
            pointerEvents: skillsVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div className="toolkit-left">
            <span className="eyebrow">(04)</span>
            <h2>
              The <i className="gold-shimmer">Toolkit</i>
            </h2>
            <ul className="toolkit-categories">
              {skillCategories.map((cat, idx) => {
                const isSelected = activeSkillCategory === cat.label
                return (
                  <li key={cat.label}>
                    <button
                      type="button"
                      className={isSelected ? 'is-active' : ''}
                      onClick={() =>
                        setActiveSkillCategory((cur) => (cur === cat.label ? null : cat.label))
                      }
                    >
                      <small>0{idx + 1}</small>
                      <span>{cat.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        {/* 05 — BY THE NUMBERS */}
        <section
          className="stage stage--numbers"
          style={{
            opacity: metricsVis,
            filter: `blur(${((1 - metricsVis) * 8).toFixed(1)}px)`,
            pointerEvents: metricsVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div className="numbers-head">
            <span className="eyebrow">(05)</span>
            <h2>
              By the <i className="gold-shimmer">Numbers</i>
            </h2>
          </div>

          <div className="numbers-accolades">
            <div>
              <strong>KPR Institute</strong>
              <span>B.E. AIML Engineering</span>
            </div>
            <div>
              <strong>{profile.cadetTitle}</strong>
              <span>Discipline &amp; Leadership</span>
            </div>
          </div>
          {hasUnverified && (
            <p className="review-note">* Marked counts flagged in src/data.js for review</p>
          )}
        </section>

        {/* 06 — CERTIFICATES */}
        <section
          className="stage stage--certificates"
          style={{
            opacity: certificatesVis,
            filter: `blur(${((1 - certificatesVis) * 8).toFixed(1)}px)`,
            transform: `translateY(${((1 - certificatesVis) * 14).toFixed(1)}px)`,
            pointerEvents: certificatesVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div className="certificates-panel">
            <div className="work-copy__meta stagger-1">
              <span className="eyebrow">
                (06) CERTIFICATES — {safeCertIdx + 1 < 10 ? `0${safeCertIdx + 1}` : safeCertIdx + 1} /{' '}
                {filteredCerts.length < 10 ? `0${filteredCerts.length}` : filteredCerts.length}
              </span>
              <span className="work-counter">{activeCertificate.date}</span>
            </div>

            <div className="cert-filter-row" role="tablist" aria-label="Certificate categories">
              {certificateCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={certCategory === cat}
                  className={certCategory === cat ? 'is-active' : ''}
                  onClick={() => {
                    setCertCategory(cat)
                    setActiveCertIdx(0)
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div key={activeCertificate.number} className="cert-card-copy">
              <span className="cert-badge">
                <Award size={12} /> {activeCertificate.badge}
                {activeCertificate.certId ? ` · ${activeCertificate.certId}` : ''}
              </span>
              <h3>{activeCertificate.title}</h3>
              <p className="cert-issuer">{activeCertificate.issuer}</p>
              <p className="cert-detail">{activeCertificate.detail}</p>
            </div>

            <div className="cert-actions-row">
              <button
                type="button"
                className="outline-button"
                onClick={() => setSelectedCert(activeCertificate)}
                onPointerMove={onMagneticMove}
                onPointerLeave={onMagneticLeave}
              >
                View Certificate <ArrowUpRight size={14} />
              </button>

              {activeCertificate.verifyUrl && (
                <a
                  className="outline-button"
                  href={activeCertificate.verifyUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify <ArrowUpRight size={14} />
                </a>
              )}

              <div className="journey-nav-row">
                <button
                  type="button"
                  className="mini-step-btn"
                  aria-label="Previous certificate"
                  onClick={() =>
                    setActiveCertIdx(
                      (cur) => (cur - 1 + filteredCerts.length) % filteredCerts.length
                    )
                  }
                >
                  <ArrowLeft size={13} />
                </button>
                <button
                  type="button"
                  className="mini-step-btn"
                  aria-label="Next certificate"
                  onClick={() => setActiveCertIdx((cur) => (cur + 1) % filteredCerts.length)}
                >
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            <div className="cert-strip" aria-label="Quick select certificate">
              {filteredCerts.map((c, idx) => (
                <button
                  key={c.number}
                  type="button"
                  className={idx === safeCertIdx ? 'is-active' : ''}
                  title={c.title}
                  onClick={() => setActiveCertIdx(idx)}
                >
                  {c.number}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 07 — CORE CAPABILITIES */}
        <section
          className="stage stage--highlights"
          style={{
            opacity: highlightsVis,
            filter: `blur(${((1 - highlightsVis) * 8).toFixed(1)}px)`,
            pointerEvents: highlightsVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div className="highlights-marquee-bg" aria-hidden="true">
            <div className="highlights-marquee-track">
              <span>{skills.join(' · ')} · {skills.join(' · ')} · </span>
              <span>{skills.join(' · ')} · {skills.join(' · ')} · </span>
            </div>
          </div>

          <div className="highlights-head">
            <span className="eyebrow">(07) CAPABILITIES</span>
            <h2>
              Four <i className="gold-shimmer">pillars</i>
            </h2>
          </div>

          <div className="highlights-orbit-controls">
            <button
              type="button"
              aria-label="Previous capability card"
              onClick={() =>
                setActiveFocusCardIndex((cur) => (cur === null ? 3 : (cur + 3) % 4))
              }
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              className="orbit-mode-pill"
              onClick={() => setActiveFocusCardIndex((cur) => (cur === null ? 0 : null))}
            >
              {activeFocusCardIndex === null
                ? 'Auto Orbiting ✦'
                : `Card 0${activeFocusCardIndex + 1} · Resume Orbit`}
            </button>
            <button
              type="button"
              aria-label="Next capability card"
              onClick={() =>
                setActiveFocusCardIndex((cur) => (cur === null ? 1 : (cur + 1) % 4))
              }
            >
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        {/* 08 — LUNAR HORIZON & CONTACT */}
        <section
          className="stage stage--contact"
          style={{
            opacity: contactVis,
            filter: `blur(${((1 - contactVis) * 8).toFixed(1)}px)`,
            pointerEvents: contactVis > 0.25 ? 'auto' : 'none'
          }}
        >
          <div className="contact-layout">
            <div className="contact-left">
              <span className="eyebrow">(08) CONTACT</span>
              <h2>
                Let&apos;s build
                <br />
                something <i className="gold-shimmer">rare.</i>
              </h2>

              <div className="socials">
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  onPointerMove={onMagneticMove}
                  onPointerLeave={onMagneticLeave}
                >
                  <Github size={17} />
                </a>
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  onPointerMove={onMagneticMove}
                  onPointerLeave={onMagneticLeave}
                >
                  <Linkedin size={17} />
                </a>
                <a
                  href={profile.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  onPointerMove={onMagneticMove}
                  onPointerLeave={onMagneticLeave}
                >
                  <Instagram size={17} />
                </a>
                <a
                  href={profile.phoneHref}
                  aria-label={`Call ${profile.phone}`}
                  onPointerMove={onMagneticMove}
                  onPointerLeave={onMagneticLeave}
                >
                  <Phone size={17} />
                </a>
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    aria-label="Email"
                    onPointerMove={onMagneticMove}
                    onPointerLeave={onMagneticLeave}
                  >
                    <Mail size={17} />
                  </a>
                )}
              </div>
            </div>

            <div className="contact-right">
              <a
                className="gold-button"
                href={profile.resume}
                download={profile.resumeDownloadName}
                onPointerMove={onMagneticMove}
                onPointerLeave={onMagneticLeave}
              >
                <Download size={15} /> Download CV
              </a>
              <button
                type="button"
                className="outline-button"
                onClick={() => setCvOpen(true)}
                onPointerMove={onMagneticMove}
                onPointerLeave={onMagneticLeave}
              >
                <FileText size={15} /> Preview CV
              </button>
              <a
                className="outline-button"
                href={profile.phoneHref}
                onPointerMove={onMagneticMove}
                onPointerLeave={onMagneticLeave}
              >
                <Phone size={15} /> {profile.phoneDisplay} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>

          <footer>
            <span>© 2026 {profile.name.toUpperCase()}</span>
            <span>{profile.location.toUpperCase()}</span>
            <button type="button" onClick={() => scrollTo('home')}>
              BACK TO TOP ↑
            </button>
          </footer>
        </section>
      </div>

      {/* NATIVE SCROLL TRACK */}
      <div className="scroll-track" aria-hidden="true" />

      {/* CV MODAL */}
      {cvOpen && (
        <div
          className="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-cv-title"
          onClick={() => setCvOpen(false)}
        >
          <div className="project-modal cv-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="project-modal__close"
              aria-label="Close CV preview"
              onClick={() => setCvOpen(false)}
            >
              <X size={18} />
            </button>

            <iframe
              src={`${profile.resume}#view=FitH`}
              title="Elanchezhiyan V Curriculum Vitae"
              className="cv-modal-frame"
            />

            <div className="project-modal__body">
              <span className="eyebrow">CURRICULUM VITAE · PDF</span>
              <h3 id="modal-cv-title">{profile.name}</h3>
              <p className="cert-issuer">
                B.E. Computer Science &amp; Engineering (AI &amp; ML) · KPR Institute of Engineering and Technology
              </p>
              <p>
                First-Year AIML undergraduate with hands-on Python, OpenCV, NLP, and supervised ML projects alongside certifications from AWS, IBM SkillsBuild, Google for Education, and MathWorks.
              </p>
              <div className="chips">
                <span>Class XII · 89.83%</span>
                <span>Class X · 89.4%</span>
                <span>English &amp; Tamil</span>
              </div>
              <div className="project-modal__links">
                <a
                  className="gold-button"
                  href={profile.resume}
                  download={profile.resumeDownloadName}
                >
                  <Download size={15} /> Download CV
                </a>
                <a
                  className="outline-button"
                  href={profile.resume}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open PDF <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATE DETAIL MODAL */}
      {selectedCert && (
        <div
          className="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-cert-title"
          onClick={() => setSelectedCert(null)}
        >
          <div className="project-modal cert-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="project-modal__close"
              aria-label="Close certificate details"
              onClick={() => setSelectedCert(null)}
            >
              <X size={18} />
            </button>

            {selectedCert.fileType === 'image' ? (
              <img src={selectedCert.file} alt={`${selectedCert.title} certificate`} />
            ) : (
              <iframe
                src={`${selectedCert.file}#view=FitH`}
                title={`${selectedCert.title} PDF preview`}
                className="cert-modal-frame"
              />
            )}

            <div className="project-modal__body">
              <span className="eyebrow">
                CERTIFICATE {selectedCert.number} · {selectedCert.badge.toUpperCase()}
              </span>
              <h3 id="modal-cert-title">{selectedCert.title}</h3>
              <p className="cert-issuer">{selectedCert.issuer}</p>
              <p>{selectedCert.detail}</p>
              <div className="chips">
                <span>{selectedCert.date}</span>
                <span>{selectedCert.category}</span>
                {selectedCert.certId && <span>{selectedCert.certId}</span>}
              </div>
              <div className="project-modal__links">
                <a
                  className="outline-button"
                  href={selectedCert.file}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Original <ArrowUpRight size={14} />
                </a>
                {selectedCert.verifyUrl && (
                  <a
                    className="gold-button"
                    href={selectedCert.verifyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Verify Credential <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROJECT DETAIL MODAL */}
      {selectedProject && (
        <div
          className="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-title"
          onClick={() => setSelectedProject(null)}
        >
          <div className="project-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="project-modal__close"
              aria-label="Close project details"
              onClick={() => setSelectedProject(null)}
            >
              <X size={18} />
            </button>
            <img src={selectedProject.image} alt={`${selectedProject.title} project preview`} />
            <div className="project-modal__body">
              <span className="eyebrow">PROJECT {selectedProject.number}</span>
              <h3 id="modal-project-title">{selectedProject.title}</h3>
              <p>{selectedProject.description}</p>
              <div className="chips">
                {selectedProject.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              {(selectedProject.github || selectedProject.demo) && (
                <div className="project-modal__links">
                  {selectedProject.github && (
                    <a
                      className="outline-button"
                      href={selectedProject.github}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Github size={15} /> GitHub <ArrowUpRight size={14} />
                    </a>
                  )}
                  {selectedProject.demo && (
                    <a
                      className="gold-button"
                      href={selectedProject.demo}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Live Demo <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <PortfolioAssistant
        readyForIntro={portraitVisible}
        reducedMotion={reducedMotion}
        isTabHidden={isTabHidden}
        hideTrigger={Boolean(selectedProject || selectedCert || cvOpen || mobileMenuOpen)}
        onNavigate={(section) => scrollTo(section)}
        onScrollRatio={(ratio) => scrollToRatio(ratio)}
        onSetTheme={(nextTheme) => setTheme(nextTheme)}
        onOpenCV={() => setCvOpen(true)}
        onSelectCertificateIndex={(idx) => {
          setCertCategory('All')
          setActiveCertIdx(idx)
        }}
        onOpenProject={(proj) => {
          const idx = projects.findIndex((p) => p.number === proj.number)
          if (idx >= 0) scrollToRatio(WORK_STOPS[idx])
          setSelectedProject(proj)
        }}
        onOpenCertificate={(cert) => {
          setCertCategory('All')
          const idx = certificates.findIndex((c) => c.number === cert.number)
          if (idx >= 0) setActiveCertIdx(idx)
          scrollTo('certificates')
          setSelectedCert(cert)
        }}
      />
    </main>
  )
}
