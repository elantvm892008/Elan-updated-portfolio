import React, { useEffect, useRef } from 'react'

export default function PortraitParticles({
  src,
  loaded,
  portraitVisible,
  heroVis,
  theme,
  isMobile,
  reducedMotion,
  isTabHidden,
  imgRef
}) {
  const canvasRef = useRef(null)
  const pointerRef = useRef({ x: -9999, y: -9999, active: false })
  const stateRef = useRef({
    loaded,
    portraitVisible,
    heroVis,
    theme,
    isMobile,
    reducedMotion,
    isTabHidden
  })

  stateRef.current = {
    loaded,
    portraitVisible,
    heroVis,
    theme,
    isMobile,
    reducedMotion,
    isTabHidden
  }

  useEffect(() => {
    if (isMobile || reducedMotion) return undefined
    const onMove = (e) => {
      pointerRef.current.x = e.clientX
      pointerRef.current.y = e.clientY
      pointerRef.current.active = true
    }
    const onLeave = () => {
      pointerRef.current.active = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [isMobile, reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || reducedMotion) return undefined

    let cancelled = false
    let rafId = 0
    let startTime = 0

    // Sample portrait image pixels into dense particle cloud
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = src

    let count = 0
    let nx = null
    let ny = null
    let sx = null
    let sy = null
    let phase = null
    let speed = null
    let sizeArr = null
    let vx = null
    let vy = null
    let ox = null
    let oy = null
    let isRim = null
    let rgbStrDark = null
    let rgbStrLight = null

    const initParticlesFromImage = () => {
      if (cancelled || !img.naturalWidth || !img.naturalHeight) return

      const maxSample = isMobile ? 130 : 210
      const aspect = img.naturalWidth / img.naturalHeight
      const sw = aspect >= 1 ? maxSample : Math.max(48, Math.round(maxSample * aspect))
      const sh = aspect >= 1 ? Math.max(48, Math.round(maxSample / aspect)) : maxSample

      const off = document.createElement('canvas')
      off.width = sw
      off.height = sh
      const octx = off.getContext('2d', { willReadFrequently: true })
      octx.drawImage(img, 0, 0, sw, sh)
      const data = octx.getImageData(0, 0, sw, sh).data

      const targetCap = isMobile ? 3600 : 7800
      const step = isMobile ? 2 : 1
      const candidates = []

      for (let py = 0; py < sh; py += step) {
        for (let px = 0; px < sw; px += step) {
          const idx = (py * sw + px) * 4
          const a = data[idx + 3]
          if (a < 60) continue

          // Detect silhouette/rim pixels for extra persistent aura motion
          const leftA = px > 0 ? data[(py * sw + (px - 1)) * 4 + 3] : 0
          const rightA = px < sw - 1 ? data[(py * sw + (px + 1)) * 4 + 3] : 0
          const topA = py > 0 ? data[((py - 1) * sw + px) * 4 + 3] : 0
          const rim = leftA < 80 || rightA < 80 || topA < 80 ? 1 : 0

          candidates.push({
            u: px / (sw - 1),
            v: py / (sh - 1),
            r: data[idx],
            g: data[idx + 1],
            b: data[idx + 2],
            rim
          })
        }
      }

      // Deterministic stride downsample to targetCap while keeping crisp uniform density
      const stride = Math.max(1, candidates.length / targetCap)
      const picked = []
      for (let i = 0; i < candidates.length; i += stride) {
        picked.push(candidates[Math.floor(i)])
      }

      count = picked.length
      nx = new Float32Array(count)
      ny = new Float32Array(count)
      sx = new Float32Array(count)
      sy = new Float32Array(count)
      phase = new Float32Array(count)
      speed = new Float32Array(count)
      sizeArr = new Float32Array(count)
      vx = new Float32Array(count)
      vy = new Float32Array(count)
      ox = new Float32Array(count)
      oy = new Float32Array(count)
      isRim = new Uint8Array(count)
      rgbStrDark = new Array(count)
      rgbStrLight = new Array(count)

      for (let i = 0; i < count; i++) {
        const c = picked[i]
        nx[i] = c.u
        ny[i] = c.v
        isRim[i] = c.rim

        // Initial swirling outer vortex coordinates around center
        const angle = Math.random() * Math.PI * 2
        const radius = 0.65 + Math.random() * 1.15
        sx[i] = 0.5 + Math.cos(angle) * radius
        sy[i] = 0.45 + Math.sin(angle) * radius * 0.95
        phase[i] = Math.random() * Math.PI * 2
        speed[i] = 0.65 + Math.random() * 0.7
        sizeArr[i] = c.rim ? 1.75 + Math.random() * 1.45 : 1.35 + Math.random() * 1.1

        // Warm gold-tinted photo palette per pixel
        const dr = Math.min(255, Math.round(c.r * 0.74 + 240 * 0.26))
        const dg = Math.min(255, Math.round(c.g * 0.74 + 208 * 0.26))
        const db = Math.min(255, Math.round(c.b * 0.74 + 138 * 0.26))
        rgbStrDark[i] = `rgb(${dr},${dg},${db})`

        const lr = Math.min(255, Math.round(c.r * 0.76 + 132 * 0.24))
        const lg = Math.min(255, Math.round(c.g * 0.76 + 90 * 0.24))
        const lb = Math.min(255, Math.round(c.b * 0.76 + 22 * 0.24))
        rgbStrLight[i] = `rgb(${lr},${lg},${lb})`
      }
    }

    if (img.complete) {
      initParticlesFromImage()
    } else {
      img.onload = initParticlesFromImage
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
    let cssW = 0
    let cssH = 0

    const syncCanvasSize = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (w > 0 && h > 0 && (w !== cssW || h !== cssH)) {
        cssW = w
        cssH = h
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
    }

    const ctx = canvas.getContext('2d')

    const render = (now) => {
      rafId = requestAnimationFrame(render)
      const s = stateRef.current
      if (s.isTabHidden || s.heroVis <= 0.015 || !s.loaded || count === 0) return

      syncCanvasSize()
      if (cssW <= 0 || cssH <= 0) return

      if (!startTime) startTime = now
      const elapsed = (now - startTime) * 0.001

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cssW, cssH)

      // Match rendered portrait bounds inside CSS image box (object-fit: contain, bottom center)
      const imgRect = imgRef?.current?.getBoundingClientRect()
      const canvasRect = canvas.getBoundingClientRect()
      let drawX = 0
      let drawY = 0
      let drawW = cssW
      let drawH = cssH

      if (imgRect && imgRect.width > 0 && imgRect.height > 0 && img.naturalWidth > 0) {
        const boxAspect = imgRect.width / imgRect.height
        const natAspect = img.naturalWidth / img.naturalHeight
        if (natAspect > boxAspect) {
          drawW = imgRect.width
          drawH = imgRect.width / natAspect
          drawX = imgRect.left - canvasRect.left
          drawY = imgRect.top - canvasRect.top + (imgRect.height - drawH)
        } else {
          drawH = imgRect.height
          drawW = imgRect.height * natAspect
          drawX = imgRect.left - canvasRect.left + (imgRect.width - drawW) / 2
          drawY = imgRect.top - canvasRect.top
        }
      }

      // Convergence progress: particles vortex into portrait over 2.35s
      const rawGather = Math.min(1, elapsed / 2.35)
      const gather = 1 - Math.pow(1 - rawGather, 3)
      const swirlAngle = (1 - gather) * 3.4

      // After photo illuminates cleanly, keep shimmering golden aura & interactive particles active
      const postFade = s.portraitVisible ? Math.max(0.32, 1 - Math.max(0, elapsed - 2.2) * 0.34) : 1
      const globalFade = s.heroVis

      // Periodic upward luminous shimmer wave across portrait
      const waveY = ((elapsed * 0.32) % 1.4) - 0.2

      // Pointer position in canvas-local pixels
      const pxLocal = pointerRef.current.active ? pointerRef.current.x - canvasRect.left : -9999
      const pyLocal = pointerRef.current.active ? pointerRef.current.y - canvasRect.top : -9999
      const repelRadius = s.isMobile ? 0 : 76
      const repelR2 = repelRadius * repelRadius

      const colors = s.theme === 'light' ? rgbStrLight : rgbStrDark
      const goldColor = s.theme === 'light' ? '#9c6b16' : '#f7e4b2'
      const cosA = Math.cos(swirlAngle)
      const sinA = Math.sin(swirlAngle)

      for (let i = 0; i < count; i++) {
        // Stagger arrival slightly per particle for organic wave assembly
        const pGather = Math.min(1, Math.max(0, (rawGather - (phase[i] / (Math.PI * 2)) * 0.22) / 0.78))
        const pEase = 1 - Math.pow(1 - pGather, 3)

        // Swirl start position toward center then lerp to pixel target
        const relX = sx[i] - 0.5
        const relY = sy[i] - 0.45
        const rotX = 0.5 + (relX * cosA - relY * sinA) * (1 - pEase * 0.6)
        const rotY = 0.45 + (relX * sinA + relY * cosA) * (1 - pEase * 0.6)

        const curU = rotX + (nx[i] - rotX) * pEase
        const curV = rotY + (ny[i] - rotY) * pEase

        let x = drawX + curU * drawW
        let y = drawY + curV * drawH

        // Subtle continuous living motion even when page is still
        const idleAmp = isRim[i] ? 3.2 : 1.15
        x += Math.cos(elapsed * 1.4 * speed[i] + phase[i]) * idleAmp
        y += Math.sin(elapsed * 1.6 * speed[i] + phase[i]) * idleAmp

        // Interactive cursor swirl/repulsion physics
        if (repelRadius > 0 && pointerRef.current.active && gather > 0.75) {
          const dx = x + ox[i] - pxLocal
          const dy = y + oy[i] - pyLocal
          const d2 = dx * dx + dy * dy
          if (d2 < repelR2 && d2 > 0.01) {
            const dist = Math.sqrt(d2)
            const force = (1 - dist / repelRadius) * 2.6
            vx[i] += (dx / dist) * force
            vy[i] += (dy / dist) * force
          }
        }

        // Spring return to resting position
        vx[i] = vx[i] * 0.88 - ox[i] * 0.08
        vy[i] = vy[i] * 0.88 - oy[i] * 0.08
        ox[i] += vx[i]
        oy[i] += vy[i]
        x += ox[i]
        y += oy[i]

        // Bottom edge soft fade matching CSS mask
        const bottomFade = curV > 0.78 ? Math.max(0, 1 - (curV - 0.78) / 0.22) : 1
        if (bottomFade <= 0.02) continue

        // Ascending golden wave highlight
        const distWave = Math.abs(curV - waveY)
        const waveBoost = distWave < 0.11 ? (1 - distWave / 0.11) : 0

        const alpha =
          (isRim[i] ? 0.92 : postFade * 0.92 + waveBoost * 0.45) * bottomFade * globalFade
        if (alpha <= 0.03) continue

        ctx.globalAlpha = Math.min(1, alpha)
        ctx.fillStyle = waveBoost > 0.35 || rawGather < 0.45 ? goldColor : colors[i]
        const sz = sizeArr[i] + waveBoost * 1.15 + (1 - pEase) * 1.2
        ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz)
      }

      ctx.globalAlpha = 1
    }

    rafId = requestAnimationFrame(render)
    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
    }
  }, [src, isMobile, reducedMotion, imgRef])

  if (reducedMotion) return null

  return <canvas ref={canvasRef} className="portrait-particles-canvas" aria-hidden="true" />
}
