import React, { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import { ArrowDown, ArrowUpRight, Github, Instagram, Linkedin, Mail, Phone } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Universe from './components/Universe'
import Loader from './components/Loader'
import { profile, projects, skills, metrics, journey } from './data'

gsap.registerPlugin(ScrollTrigger)

export default function App() {
  const progress = useRef(0)
  const [loaded, setLoaded] = useState(false)
  const [portraitVisible, setPortraitVisible] = useState(false)
  const [scrollPct, setScrollPct] = useState(0)
  const [heroScroll, setHeroScroll] = useState(0)
  const [openProjectNumber, setOpenProjectNumber] = useState(null)
  const [lastProject, setLastProject] = useState(null)
  const openProject = projects.find((project) => project.number === openProjectNumber) || lastProject

  useEffect(() => {
    let n = 0
    let doneTimeout
    let portraitTimeout
    const timer = setInterval(() => {
      n = Math.min(100, n + 5)
      if (n === 100) {
        clearInterval(timer)
        doneTimeout = setTimeout(() => {
          setLoaded(true)
          // Reveal portrait right as PORTFOLIO morphs into ELANCHEZHIYAN (matching the video!)
          portraitTimeout = setTimeout(() => setPortraitVisible(true), 2150)
        }, 350)
      }
    }, 35)

    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const ratio = max > 0 ? window.scrollY / max : 0
      progress.current = ratio
      setScrollPct(ratio)
      setHeroScroll(Math.min(1, window.scrollY / (window.innerHeight * 0.72)))
    }
    window.addEventListener('scroll', update, { passive: true })
    update()

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal').forEach((el) =>
        gsap.fromTo(
          el,
          { opacity: 0, y: 45, filter: 'blur(8px)' },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 82%',
              toggleActions: 'play none none reverse'
            }
          }
        )
      )
    })

    return () => {
      clearInterval(timer)
      clearTimeout(doneTimeout)
      clearTimeout(portraitTimeout)
      window.removeEventListener('scroll', update)
      ctx.revert()
    }
  }, [])

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main>
      <Loader done={loaded} />
      <div className="canvas-wrap">
        <Canvas
          camera={{ position: [0, 0, 13], fov: 48 }}
          dpr={[1, 1.5]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
        >
          <Universe progress={progress} loaded={loaded} />
          <Preload all />
        </Canvas>
      </div>
      <div className="grain" />

      <header className="topbar">
        <button className="brand" onClick={() => scrollTo('home')}>
          E<span>V</span>
          <small> / PORTFOLIO</small>
        </button>
        <nav>
          {[
            ['Work', 'work'],
            ['About', 'about'],
            ['Skills', 'skills'],
            ['Journey', 'journey'],
            ['Contact', 'contact']
          ].map(([t, id]) => (
            <button key={id} onClick={() => scrollTo(id)}>
              {t}
            </button>
          ))}
        </nav>
      </header>

      <div className="scroll-progress">
        <span style={{ transform: `scaleX(${Math.max(0.02, scrollPct)})` }} />
      </div>

      <section className="scene hero" id="home">
        <div className="hero-kicker">
          <span className="live-dot" /> AVAILABLE FOR OPPORTUNITIES
        </div>

        {/* Cinematic video-style portrait rising out of atmospheric mist in front of particle name */}
        <div
          className={`hero-portrait-stage ${portraitVisible ? 'is-visible' : ''}`}
          style={{
            opacity: portraitVisible ? Math.max(0, 1 - heroScroll * 1.25) : 0,
            transform: `translate3d(-50%, ${heroScroll * 42}px, 0) scale(${1 - heroScroll * 0.05})`
          }}
        >
          <div className="hero-portrait-glow" />
          <img
            src={profile.portrait}
            alt={`${profile.name} — ${profile.role}`}
            className="hero-portrait-img"
          />
        </div>

        {/* Rolling atmospheric mist layers matching the video reveal */}
        <div
          className={`hero-mist ${loaded ? 'is-active' : ''}`}
          style={{ opacity: Math.max(0, 1 - heroScroll * 1.4) }}
          aria-hidden="true"
        >
          <span className="mist-layer mist-layer--back" />
          <span className="mist-layer mist-layer--front" />
        </div>

        <div className="hero-bottom">
          <p>
            <strong>{profile.role.toUpperCase()}</strong>
            <br />
            {profile.name.toUpperCase()} · {profile.location.toUpperCase()}
          </p>
          <div>
            <span>SCROLL TO EXPLORE</span>
            <ArrowDown size={16} />
          </div>
            <p className="hero-index">01 — 07</p>
        </div>
      </section>

      <section className="scene intro" id="about">
        <div className="intro-ring">
          <div className="ring-inner">
            <span className="eyebrow">02 — ABOUT MY APPROACH</span>
            <h2>
              I turn ideas into <i>useful AI</i> projects, from recommendation systems to computer vision.
            </h2>
          </div>
        </div>
        <div className="stats">
          {profile.stats.map((s) => (
            <div key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="scene orbit" id="skills">
        <div className="orbit-copy reveal">
          <span className="eyebrow">03 — THE TOOLKIT</span>
          <h2>
            Curiosity is my <i>operating system.</i>
          </h2>
          <p>Exploring the intersection of intelligence, engineering and human experience.</p>
        </div>
        <div className="skill-cloud">
          {skills.map((s, i) => (
            <span key={s} style={{ '--i': i }}>
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="scene constellation" id="work">
        <div className="section-head reveal">
          <span className="eyebrow">04 — SELECTED WORK</span>
          <h2>
            Ideas made <i>tangible.</i>
          </h2>
          <p className="constellation-intro">Choose a project to open its poster, overview, and tools.</p>
        </div>
        <div className="constellation-cards">
          {projects.map((p, i) => (
            <article key={p.number} className={`constellation-card reveal ${openProjectNumber === p.number ? 'constellation-card--expanded' : ''}`}>
              <button
                className="constellation-card__trigger"
                type="button"
                aria-expanded={openProjectNumber === p.number}
                aria-controls="project-details"
                onClick={() => {
                  setLastProject(p)
                  setOpenProjectNumber((current) => current === p.number ? null : p.number)
                }}
              >
                <span>0{i + 1} / EXPERIMENT</span>
                <h3>{p.title}</h3>
                <p>{p.tags.slice(0, 3).join(' · ')}</p>
                <ArrowUpRight className="constellation-card__arrow" size={18} />
              </button>
            </article>
          ))}
        </div>
        <div className={`project-feature ${openProject ? 'project-feature--open' : ''}`} id="project-details" aria-hidden={!openProject}>
          {lastProject && (
            <div className="project-feature__content" key={openProject.number}>
              <img src={openProject.image} alt={`${openProject.title} project poster`} />
              <div>
                <span className="eyebrow">PROJECT {openProject.number} — OVERVIEW</span>
                <h3>{openProject.title}</h3>
                <p>{openProject.description}</p>
                <div className="chips">{openProject.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="scene metrics">
        <div className="section-head reveal">
          <span className="eyebrow">05 — BY THE NUMBERS</span>
          <h2>Progress, in <i>motion.</i></h2>
        </div>
        <div className="metric-grid">
          {metrics.map((metric, i) => (
            <div className="metric reveal" key={`${metric.value}-${i}`}>
              <div className="metric-bar" style={{ height: `${80 + i * 27}px` }} />
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="scene journey" id="journey">
        <div className="section-head reveal">
          <span className="eyebrow">06 — THE JOURNEY</span>
          <h2>Still becoming.</h2>
        </div>
        <div className="timeline">
          {journey.map((item) => (
            <article className="timeline-item reveal" key={`${item.year}-${item.title}`}>
              <strong>{item.year}</strong>
              <div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
              <span className="timeline-dot" />
            </article>
          ))}
        </div>
      </section>

      <section className="scene contact" id="contact">
        <div className="contact-content reveal">
          <span className="eyebrow">07 — THE NEXT CHAPTER</span>
          <h2>
            Have a good
            <br />
            problem? <i>Let&apos;s talk.</i>
          </h2>
          <p>
            {profile.name} · {profile.role} — Open to meaningful collaborations, internships, and
            opportunities to build intelligent systems.
          </p>
          <div className="contact-actions">
            <a className="gold-button" href={profile.phoneHref}>
              <Phone size={15} /> {profile.phoneDisplay} <ArrowUpRight size={15} />
            </a>
            <a className="outline-button" href={profile.linkedin} target="_blank" rel="noreferrer">
              Connect on LinkedIn <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="socials">
            <a href={profile.github} target="_blank" rel="noreferrer">
              <Github size={16} /> GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              <Linkedin size={16} /> LinkedIn
            </a>
            <a href={profile.instagram} target="_blank" rel="noreferrer">
              <Instagram size={16} /> Instagram
            </a>
            <a href={profile.phoneHref}>
              <Phone size={16} /> {profile.phone}
            </a>
            {profile.email && (
              <a href={`mailto:${profile.email}`}>
                <Mail size={16} /> Email
              </a>
            )}
          </div>
        </div>
        <footer>
          <span>{profile.name.toUpperCase()} © 2026</span>
          <span>{profile.role.toUpperCase()}</span>
          <button onClick={() => scrollTo('home')}>BACK TO TOP ↑</button>
        </footer>
      </section>
    </main>
  )
}
