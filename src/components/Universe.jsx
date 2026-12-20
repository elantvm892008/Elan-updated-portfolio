import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { metrics, profile, projects, skills } from '../data'

function useRadialGlowTexture(inner, mid) {
  return useMemo(() => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    const c = size / 2
    const g = ctx.createRadialGradient(c, c, 0, c, c, c)
    g.addColorStop(0, inner)
    g.addColorStop(0.35, mid)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    return tex
  }, [inner, mid])
}

function useMoonSurfaceTexture() {
  return useMemo(() => {
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#e5dcc8'
    ctx.fillRect(0, 0, size, size)

    const patches = [
      [175, 185, 102, 'rgba(130,118,96,0.34)'],
      [295, 165, 118, 'rgba(118,107,88,0.38)'],
      [225, 295, 128, 'rgba(136,125,104,0.28)'],
      [355, 290, 86, 'rgba(115,105,86,0.32)'],
      [130, 315, 72, 'rgba(128,116,96,0.26)']
    ]
    patches.forEach(([x, y, r, color]) => {
      const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    })

    for (let i = 0; i < 190; i++) {
      const x = (i * 73) % size
      const y = (i * 137) % size
      const r = 2 + (i % 7) * 2.1
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 === 0 ? 'rgba(95,86,70,0.16)' : 'rgba(250,242,226,0.16)'
      ctx.fill()
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }, [])
}

function buildFourPointStarGeometry() {
  const segTheta = 96
  const segRho = 24
  const positions = []
  const indices = []

  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1
    const baseIndex = side * (segRho + 1) * (segTheta + 1)

    for (let ir = 0; ir <= segRho; ir++) {
      const rho = ir / segRho
      for (let it = 0; it <= segTheta; it++) {
        const theta = (it / segTheta) * Math.PI * 2
        const lobe = 0.5 + 0.5 * Math.cos(4 * theta)
        const rMax = 0.52 + 1.45 * Math.pow(lobe, 2.35)
        const r = rho * rMax
        const x = Math.cos(theta) * r
        const y = Math.sin(theta) * r
        const dome = Math.pow(Math.max(0, 1 - rho * rho), 0.72)
        const ridge = 0.72 + 0.28 * Math.pow(lobe, 1.4)
        const z = sign * 0.56 * dome * ridge
        positions.push(x, y, z)
      }
    }

    for (let ir = 0; ir < segRho; ir++) {
      for (let it = 0; it < segTheta; it++) {
        const a = baseIndex + ir * (segTheta + 1) + it
        const b = baseIndex + (ir + 1) * (segTheta + 1) + it
        const c = baseIndex + (ir + 1) * (segTheta + 1) + (it + 1)
        const d = baseIndex + ir * (segTheta + 1) + (it + 1)
        if (side === 0) indices.push(a, b, d, b, c, d)
        else indices.push(a, d, b, b, d, c)
      }
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function createFocusCardTexture(code, title, subtitle, variant, isLight = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 420
  canvas.height = 540
  const ctx = canvas.getContext('2d')

  if (isLight) {
    if (variant === 'chrome') {
      const grad = ctx.createConicGradient(2.2, 210, 270)
      grad.addColorStop(0, '#c6b084')
      grad.addColorStop(0.25, '#fffaf0')
      grad.addColorStop(0.5, '#b29763')
      grad.addColorStop(0.75, '#f4e8cd')
      grad.addColorStop(1, '#c6b084')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 420, 540)
      ctx.fillStyle = 'rgba(252, 248, 240, 0.42)'
      ctx.fillRect(0, 0, 420, 540)
    } else {
      const bg = ctx.createLinearGradient(0, 0, 420, 540)
      bg.addColorStop(0, '#fcf9f1')
      bg.addColorStop(1, '#ece3d0')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 420, 540)

      if (variant === 'ribbed') {
        ctx.strokeStyle = 'rgba(123, 86, 26, 0.14)'
        ctx.lineWidth = 2
        for (let i = -540; i < 600; i += 14) {
          ctx.beginPath()
          ctx.moveTo(i, 0)
          ctx.lineTo(i + 420, 540)
          ctx.stroke()
        }
      }
    }

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.56)'
    ctx.lineWidth = 3
    ctx.strokeRect(8, 8, 404, 524)

    const glow = ctx.createRadialGradient(210, 170, 12, 210, 170, 180)
    glow.addColorStop(0, 'rgba(182, 138, 62, 0.24)')
    glow.addColorStop(1, 'rgba(252, 249, 241, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 420, 540)

    ctx.fillStyle = '#7b561a'
    ctx.font = '500 20px monospace'
    ctx.fillText(code, 36, 62)

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.28)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(36, 86)
    ctx.lineTo(384, 86)
    ctx.stroke()

    ctx.fillStyle = '#1b1711'
    ctx.font = '600 34px Georgia, serif'
    const words = title.split(' ')
    let line = ''
    let y = 340
    words.forEach((w) => {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > 340) {
        ctx.fillText(line, 36, y)
        y += 42
        line = w
      } else {
        line = test
      }
    })
    if (line) ctx.fillText(line, 36, y)

    ctx.fillStyle = '#5c4f3d'
    ctx.font = '400 19px sans-serif'
    ctx.fillText(subtitle, 36, y + 48)
  } else {
    if (variant === 'chrome') {
      const grad = ctx.createConicGradient(2.2, 210, 270)
      grad.addColorStop(0, '#6a5e48')
      grad.addColorStop(0.25, '#f2e5c6')
      grad.addColorStop(0.5, '#594e3b')
      grad.addColorStop(0.75, '#e8d7b0')
      grad.addColorStop(1, '#6a5e48')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 420, 540)
      ctx.fillStyle = 'rgba(12, 10, 8, 0.42)'
      ctx.fillRect(0, 0, 420, 540)
    } else {
      const bg = ctx.createLinearGradient(0, 0, 420, 540)
      bg.addColorStop(0, '#1a1712')
      bg.addColorStop(1, '#080706')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 420, 540)

      if (variant === 'ribbed') {
        ctx.strokeStyle = 'rgba(235, 214, 168, 0.08)'
        ctx.lineWidth = 2
        for (let i = -540; i < 600; i += 14) {
          ctx.beginPath()
          ctx.moveTo(i, 0)
          ctx.lineTo(i + 420, 540)
          ctx.stroke()
        }
      }
    }

    ctx.strokeStyle = 'rgba(230, 205, 152, 0.48)'
    ctx.lineWidth = 3
    ctx.strokeRect(8, 8, 404, 524)

    const glow = ctx.createRadialGradient(210, 170, 12, 210, 170, 180)
    glow.addColorStop(0, 'rgba(242, 218, 165, 0.28)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 420, 540)

    ctx.fillStyle = '#d6b779'
    ctx.font = '500 20px monospace'
    ctx.fillText(code, 36, 62)

    ctx.strokeStyle = 'rgba(230, 205, 155, 0.25)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(36, 86)
    ctx.lineTo(384, 86)
    ctx.stroke()

    ctx.fillStyle = '#f8f3e8'
    ctx.font = '600 34px Georgia, serif'
    const words = title.split(' ')
    let line = ''
    let y = 340
    words.forEach((w) => {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > 340) {
        ctx.fillText(line, 36, y)
        y += 42
        line = w
      } else {
        line = test
      }
    })
    if (line) ctx.fillText(line, 36, y)

    ctx.fillStyle = '#c4b8a2'
    ctx.font = '400 19px sans-serif'
    ctx.fillText(subtitle, 36, y + 48)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function drawProjectSlabCanvas(canvas, project, img, isLight = false) {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')

  if (isLight) {
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#fdfaf3')
    bg.addColorStop(0.55, '#f5efe2')
    bg.addColorStop(1, '#eae0cc')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    const topGlow = ctx.createRadialGradient(w / 2, 120, 10, w / 2, 120, 260)
    topGlow.addColorStop(0, 'rgba(176, 130, 52, 0.16)')
    topGlow.addColorStop(1, 'rgba(253, 250, 243, 0)')
    ctx.fillStyle = topGlow
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.48)'
    ctx.lineWidth = 3
    ctx.strokeRect(8, 8, w - 16, h - 16)

    ctx.fillStyle = '#7b561a'
    ctx.font = '500 16px monospace'
    ctx.fillText(`${project.number}  ·  ${project.tags[0]?.toUpperCase() || 'AI'}`, 34, 48)

    ctx.fillStyle = '#7b561a'
    ctx.beginPath()
    ctx.arc(w - 92, 42, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#5c4f3d'
    ctx.font = '500 14px monospace'
    ctx.fillText('LIVE', w - 80, 47)

    ctx.strokeStyle = 'rgba(27, 23, 17, 0.12)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(30, 68)
    ctx.lineTo(w - 30, 68)
    ctx.stroke()

    const boxX = 34
    const boxY = 92
    const boxW = w - 68
    const boxH = 385
    ctx.fillStyle = '#e6dcc8'
    ctx.fillRect(boxX, boxY, boxW, boxH)

    if (img) {
      const scale = Math.max(boxW / img.width, boxH / img.height)
      const dw = img.width * scale
      const dh = img.height * scale
      const dx = boxX + (boxW - dw) / 2
      const dy = boxY + (boxH - dh) / 2
      ctx.save()
      ctx.beginPath()
      ctx.rect(boxX, boxY, boxW, boxH)
      ctx.clip()
      ctx.globalAlpha = 0.94
      ctx.drawImage(img, dx, dy, dw, dh)
      const fade = ctx.createLinearGradient(0, boxY, 0, boxY + boxH)
      fade.addColorStop(0, 'rgba(248, 243, 232, 0.08)')
      fade.addColorStop(0.7, 'rgba(248, 243, 232, 0.04)')
      fade.addColorStop(1, 'rgba(242, 235, 220, 0.65)')
      ctx.fillStyle = fade
      ctx.fillRect(boxX, boxY, boxW, boxH)
      ctx.restore()
    }

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.34)'
    ctx.strokeRect(boxX, boxY, boxW, boxH)

    ctx.fillStyle = '#1b1711'
    ctx.font = '500 26px Georgia, serif'
    ctx.fillText(project.title, 34, 535, w - 68)

    ctx.fillStyle = '#5d503d'
    ctx.font = '400 15px monospace'
    ctx.fillText(project.tags.slice(0, 3).join('  ·  '), 34, 570, w - 68)

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.22)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(34, 612)
    ctx.lineTo(w - 34, 612)
    ctx.stroke()

    ctx.strokeStyle = '#7b561a'
    ctx.beginPath()
    ctx.moveTo(34, 612)
    ctx.lineTo(34 + (w - 68) * (0.58 + Number(project.number) * 0.07), 612)
    ctx.stroke()
    return
  }

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#171511')
  bg.addColorStop(0.5, '#0c0b09')
  bg.addColorStop(1, '#070706')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const topGlow = ctx.createRadialGradient(w / 2, 120, 10, w / 2, 120, 260)
  topGlow.addColorStop(0, 'rgba(225, 200, 148, 0.2)')
  topGlow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(228, 205, 160, 0.45)'
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, w - 16, h - 16)

  ctx.fillStyle = '#c8aa74'
  ctx.font = '500 16px monospace'
  ctx.fillText(`${project.number}  ·  ${project.tags[0]?.toUpperCase() || 'AI'}`, 34, 48)

  ctx.fillStyle = '#e8d7b2'
  ctx.beginPath()
  ctx.arc(w - 92, 42, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#b4a894'
  ctx.font = '500 14px monospace'
  ctx.fillText('LIVE', w - 80, 47)

  ctx.strokeStyle = 'rgba(255,255,255,0.1)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(30, 68)
  ctx.lineTo(w - 30, 68)
  ctx.stroke()

  const boxX = 34
  const boxY = 92
  const boxW = w - 68
  const boxH = 385
  ctx.fillStyle = '#090807'
  ctx.fillRect(boxX, boxY, boxW, boxH)

  if (img) {
    const scale = Math.max(boxW / img.width, boxH / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    const dx = boxX + (boxW - dw) / 2
    const dy = boxY + (boxH - dh) / 2
    ctx.save()
    ctx.beginPath()
    ctx.rect(boxX, boxY, boxW, boxH)
    ctx.clip()
    ctx.globalAlpha = 0.88
    ctx.drawImage(img, dx, dy, dw, dh)
    const fade = ctx.createLinearGradient(0, boxY, 0, boxY + boxH)
    fade.addColorStop(0, 'rgba(8, 8, 7, 0.25)')
    fade.addColorStop(0.65, 'rgba(8, 8, 7, 0.14)')
    fade.addColorStop(1, 'rgba(10, 9, 8, 0.92)')
    ctx.fillStyle = fade
    ctx.fillRect(boxX, boxY, boxW, boxH)
    ctx.restore()
  }

  ctx.strokeStyle = 'rgba(214, 183, 121, 0.28)'
  ctx.strokeRect(boxX, boxY, boxW, boxH)

  ctx.fillStyle = '#f2ead8'
  ctx.font = '500 26px Georgia, serif'
  ctx.fillText(project.title, 34, 535, w - 68)

  ctx.fillStyle = '#a79c89'
  ctx.font = '400 15px monospace'
  ctx.fillText(project.tags.slice(0, 3).join('  ·  '), 34, 570, w - 68)

  ctx.strokeStyle = 'rgba(214, 183, 121, 0.22)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(34, 612)
  ctx.lineTo(w - 34, 612)
  ctx.stroke()

  ctx.strokeStyle = '#e5c98f'
  ctx.beginPath()
  ctx.moveTo(34, 612)
  ctx.lineTo(34 + (w - 68) * (0.58 + Number(project.number) * 0.07), 612)
  ctx.stroke()
}

function useProjectSlabTexture(project, isLight) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 660
    drawProjectSlabCanvas(canvas, project, null, isLight)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      drawProjectSlabCanvas(canvas, project, img, isLight)
      tex.needsUpdate = true
    }
    img.src = project.image

    return tex
  }, [project, isLight])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function MistCloudSea({ cameraZRef, themeMixRef, reducedMotion }) {
  const matRef = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCamZ: { value: 12 },
      uLightMix: { value: 0 },
      uMotion: { value: reducedMotion ? 0 : 1 }
    }),
    [reducedMotion]
  )

  useFrame((state) => {
    if (!matRef.current) return
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    matRef.current.uniforms.uCamZ.value = cameraZRef.current
    matRef.current.uniforms.uLightMix.value = themeMixRef.current
    matRef.current.uniforms.uMotion.value = reducedMotion ? 0 : 1
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, -210]} frustumCulled={false}>
      <planeGeometry args={[220, 520, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uCamZ;
          uniform float uLightMix;
          uniform float uMotion;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise(p);
              p *= 2.04;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            float t = uTime * 0.16 * uMotion;
            vec2 uv = vWorldPos.xz * vec2(0.08, 0.09);
            float n1 = fbm(uv + vec2(t * 0.95, -t * 0.45));
            float n2 = fbm(uv * 1.85 - vec2(t * 0.55, t * 0.32));
            float billow = smoothstep(0.2, 0.85, n1 * 0.66 + n2 * 0.42);

            float distToCam = abs(vWorldPos.z - (uCamZ - 11.0));
            float zFade = 1.0 - smoothstep(7.0, 44.0, distToCam);
            float xFade = 1.0 - smoothstep(12.0, 46.0, abs(vWorldPos.x));

            vec3 darkShadow = vec3(0.05, 0.045, 0.036);
            vec3 darkMist = vec3(0.78, 0.74, 0.63);
            vec3 darkHigh = vec3(0.95, 0.90, 0.77);

            // Airy warm sandstone-to-ivory sunlit clouds in Light Mode
            vec3 lightShadow = vec3(0.81, 0.75, 0.64);
            vec3 lightMist = vec3(0.93, 0.90, 0.83);
            vec3 lightHigh = vec3(1.0, 0.99, 0.96);

            vec3 colDark = mix(darkShadow, darkMist, billow * 0.85);
            colDark = mix(colDark, darkHigh, smoothstep(0.58, 0.94, billow) * 0.46);

            vec3 colLight = mix(lightShadow, lightMist, billow * 0.88);
            colLight = mix(colLight, lightHigh, smoothstep(0.58, 0.94, billow) * 0.52);

            vec3 col = mix(colDark, colLight, uLightMix);
            float alpha = (0.28 + billow * 0.66) * zFade * xFade;
            gl_FragColor = vec4(col, alpha);
          }
        `}
      />
    </mesh>
  )
}

function UniverseStars({ count, themeMixRef, reducedMotion }) {
  const matRef = useRef()
  const { geometry, uniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const phases = new Float32Array(count)
    const sizes = new Float32Array(count)
    const tints = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = 10 + Math.random() * 68
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = -0.5 + Math.abs(Math.sin(angle)) * radius * 0.72
      positions[i * 3 + 2] = 28 - Math.random() * 485
      phases[i] = Math.random() * Math.PI * 2
      sizes[i] = 0.85 + Math.random() * 2.2
      tints[i] = Math.random()
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1))

    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uLightMix: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
        uMotion: { value: reducedMotion ? 0 : 1 }
      }
    }
  }, [count, reducedMotion])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime
      matRef.current.uniforms.uLightMix.value = themeMixRef.current
      matRef.current.uniforms.uMotion.value = reducedMotion ? 0 : 1
    }
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform float uPixelRatio;
          uniform float uMotion;
          attribute float aPhase;
          attribute float aSize;
          attribute float aTint;
          varying float vTwinkle;
          varying float vTint;

          void main() {
            vTint = aTint;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float dist = max(-mvPosition.z, 1.0);
            float zFade = 1.0 - smoothstep(32.0, 75.0, dist);
            vTwinkle = (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.45 * uMotion + aPhase))) * zFade;
            gl_PointSize = clamp(aSize * 28.0 * uPixelRatio / dist, 1.2, 6.2);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform float uLightMix;
          varying float vTwinkle;
          varying float vTint;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float core = smoothstep(0.5, 0.04, d);
            vec3 darkStar = mix(vec3(0.96, 0.95, 0.92), vec3(0.9, 0.78, 0.55), vTint);
            vec3 lightStar = mix(vec3(0.24, 0.19, 0.12), vec3(0.58, 0.41, 0.14), vTint);
            vec3 c = mix(darkStar, lightStar, uLightMix);
            gl_FragColor = vec4(c, core * vTwinkle * mix(0.92, 0.62, uLightMix));
          }
        `}
      />
    </points>
  )
}

function GoldenEmbers({ count, themeMixRef, reducedMotion }) {
  const matRef = useRef()
  const { geometry, uniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const phases = new Float32Array(count)
    const scales = new Float32Array(count)
    const speeds = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22
      positions[i * 3 + 1] = -2.0 + Math.random() * 8.5
      positions[i * 3 + 2] = 20 - Math.random() * 465
      phases[i] = Math.random() * Math.PI * 2
      scales[i] = 0.75 + Math.random() * 1.5
      speeds[i] = 0.4 + Math.random() * 0.6
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))

    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uLightMix: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
        uMotion: { value: reducedMotion ? 0 : 1 }
      }
    }
  }, [count, reducedMotion])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime
      matRef.current.uniforms.uLightMix.value = themeMixRef.current
      matRef.current.uniforms.uMotion.value = reducedMotion ? 0 : 1
    }
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform float uPixelRatio;
          uniform float uMotion;
          attribute float aPhase;
          attribute float aScale;
          attribute float aSpeed;
          varying float vAlpha;

          void main() {
            vec3 pos = position;
            float t = uTime * aSpeed * uMotion;
            pos.x += sin(t + aPhase) * 0.8 + cos(t * 0.55 + aPhase) * 0.4;
            pos.y += mod(t * 0.42 + aPhase, 6.0) - 3.0;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            float dist = max(-mvPosition.z, 1.0);
            float fade = smoothstep(2.0, 5.5, dist) * (1.0 - smoothstep(20.0, 42.0, dist));
            vAlpha = fade * (0.48 + 0.42 * sin(uTime * 1.7 * uMotion + aPhase));
            gl_PointSize = clamp(aScale * 36.0 * uPixelRatio / dist, 1.5, 19.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform float uLightMix;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float glow = pow(1.0 - d * 2.0, 2.2);
            vec3 c = mix(vec3(0.96, 0.85, 0.59), vec3(0.58, 0.40, 0.12), uLightMix);
            gl_FragColor = vec4(c, glow * vAlpha * mix(0.8, 0.65, uLightMix));
          }
        `}
      />
    </points>
  )
}

function PeripheralSpaceShards({ cameraZRef, isLight, reducedMotion }) {
  const groupRef = useRef()
  const shards = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: (i % 2 === 0 ? -1 : 1) * (5.6 + (i % 3) * 1.8),
        y: Math.sin(i * 1.7) * 2.6,
        z: 4 - i * 28,
        scale: 0.28 + (i % 4) * 0.12
      })),
    []
  )

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime
    groupRef.current.children.forEach((mesh, i) => {
      const dist = Math.abs(cameraZRef.current - shards[i].z)
      mesh.visible = dist < 38
      if (!mesh.visible || reducedMotion) return
      mesh.rotation.x += delta * (0.25 + (i % 3) * 0.1)
      mesh.rotation.y += delta * 0.32
      mesh.position.y = shards[i].y + Math.sin(t * 0.7 + i) * 0.35
    })
  })

  return (
    <group ref={groupRef}>
      {shards.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} scale={s.scale}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial
            color={isLight ? '#7a561a' : '#d6b779'}
            wireframe
            transparent
            opacity={isLight ? 0.38 : 0.32}
          />
        </mesh>
      ))}
    </group>
  )
}

function WarpStreaks({ cameraZRef, scrollVelocityRef, isLight, isMobile, reducedMotion }) {
  const linesRef = useRef()
  const matRef = useRef()
  const count = isMobile ? 48 : 110

  const { geometry, seeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 6)
    const s = []
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = 2.8 + Math.random() * 8.5
      const x = Math.cos(angle) * r
      const y = Math.sin(angle) * r * 0.65
      const z = -Math.random() * 34
      s.push({ x, y, z })
      pos[i * 6] = x
      pos[i * 6 + 1] = y
      pos[i * 6 + 2] = z
      pos[i * 6 + 3] = x
      pos[i * 6 + 4] = y
      pos[i * 6 + 5] = z - 0.5
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { geometry: geo, seeds: s }
  }, [count])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    if (!linesRef.current || !matRef.current || reducedMotion) return
    const vel = Math.abs(scrollVelocityRef?.current || 0)
    const warp = THREE.MathUtils.clamp(vel / 45, 0, 1)
    matRef.current.opacity = warp * 0.58
    linesRef.current.visible = warp > 0.03
    if (warp <= 0.03) return

    linesRef.current.position.z = cameraZRef.current
    const arr = linesRef.current.geometry.attributes.position.array
    const streakLen = 0.5 + warp * 4.5
    const dt = Math.min(delta, 0.05)

    for (let i = 0; i < count; i++) {
      seeds[i].z += dt * (14 + vel * 0.85)
      if (seeds[i].z > 1) seeds[i].z = -34
      const k = i * 6
      arr[k + 2] = seeds[i].z
      arr[k + 5] = seeds[i].z - streakLen
    }
    linesRef.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <lineSegments ref={linesRef} geometry={geometry} visible={false} frustumCulled={false}>
      <lineBasicMaterial
        ref={matRef}
        color={isLight ? '#6e4e18' : '#f7e7c4'}
        transparent
        opacity={0}
      />
    </lineSegments>
  )
}

function MeteorShower({ cameraZRef, isLight, reducedMotion }) {
  const lineRefs = useRef([])
  const meteors = useMemo(
    () => [
      { period: 4.8, offset: 0.4, startX: -11, startY: 5.6, dirX: 15, dirY: -4.4 },
      { period: 6.4, offset: 2.9, startX: 12, startY: 6.4, dirX: -16, dirY: -4.0 }
    ],
    []
  )

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -2.1, 0.62, 0], 3))
    return g
  }, [])

  useEffect(() => () => geo.dispose(), [geo])

  useFrame((state) => {
    if (reducedMotion) return
    const t = state.clock.elapsedTime
    meteors.forEach((m, i) => {
      const line = lineRefs.current[i]
      if (!line) return
      const local = ((t + m.offset) % m.period) / 1.1
      if (local > 1) {
        line.visible = false
        return
      }
      line.visible = true
      line.position.set(
        m.startX + m.dirX * local,
        m.startY + m.dirY * local,
        cameraZRef.current - 25
      )
      line.material.opacity = Math.sin(local * Math.PI) * 0.9
    })
  })

  return (
    <>
      {meteors.map((_, i) => (
        <line key={i} ref={(el) => (lineRefs.current[i] = el)} geometry={geo} visible={false}>
          <lineBasicMaterial color={isLight ? '#7a561a' : '#fff1d0'} transparent opacity={0.85} />
        </line>
      ))}
    </>
  )
}

function ParticleWord({ cameraZRef, loaded, isLight, isMobile, reducedMotion }) {
  const points = useRef()
  const matRef = useRef()
  const introElapsed = useRef(0)
  const { viewport } = useThree()

  const { from, to, scatter, introScatter } = useMemo(() => {
    const sampleWord = (word, maxWidthPx = 1380) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = 300
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      let fontSize = 175
      ctx.font = `800 ${fontSize}px Inter, Arial, sans-serif`
      while (ctx.measureText(word).width > maxWidthPx && fontSize > 56) {
        fontSize -= 4
        ctx.font = `800 ${fontSize}px Inter, Arial, sans-serif`
      }
      ctx.fillText(word, canvas.width / 2, canvas.height / 2)

      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const pts = []
      const step = 4
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
          if (pixels[(y * canvas.width + x) * 4 + 3] > 90) {
            pts.push([
              (x - canvas.width / 2) / 100,
              (canvas.height / 2 - y) / 100,
              (Math.random() - 0.5) * 0.22
            ])
          }
        }
      }
      return pts
    }

    const a = sampleWord('PORTFOLIO', 1240)
    const b = sampleWord((profile.heroName || profile.name).toUpperCase(), 1380)
    const count = Math.min(Math.max(a.length, b.length), 6400)

    const pad = (arr, target) => {
      const out = []
      for (let i = 0; i < target; i++) out.push(arr[i % arr.length])
      return out
    }

    const fromPts = pad(a, count)
    const toPts = pad(b, count)
    const scatterPts = Array.from({ length: count }, () => [
      (Math.random() - 0.5) * 5.6,
      (Math.random() - 0.35) * 3.8,
      (Math.random() - 0.5) * 4.0
    ])
    const introPts = Array.from({ length: count }, () => [
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.2) * 6,
      (Math.random() - 0.5) * 5
    ])

    return { from: fromPts, to: toPts, scatter: scatterPts, introScatter: introPts }
  }, [])

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const positions = new Float32Array(from.length * 3)
    const startPts = reducedMotion ? to : introScatter
    for (let i = 0; i < startPts.length; i++) {
      positions[i * 3] = startPts[i][0]
      positions[i * 3 + 1] = startPts[i][1]
      positions[i * 3 + 2] = startPts[i][2]
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [from, to, introScatter, reducedMotion])

  useEffect(() => () => geometry.dispose(), [geometry])

  const responsiveScale = useMemo(() => {
    const targetSpan = Math.min(viewport.width * (isMobile ? 0.78 : 0.85), 14.6)
    return THREE.MathUtils.clamp(targetSpan / 15.2, 0.3, 1.02)
  }, [viewport.width, isMobile])

  useFrame((state, delta) => {
    if (!points.current) return
    const heroFade = THREE.MathUtils.clamp(1 - (12 - cameraZRef.current) / 14, 0, 1)
    points.current.material.opacity = heroFade * 0.96
    points.current.visible = heroFade > 0.01
    if (reducedMotion || heroFade <= 0.01) return

    if (loaded) {
      introElapsed.current = Math.min(introElapsed.current + delta, 12)
    }

    const coalesce = THREE.MathUtils.clamp(introElapsed.current / 0.8, 0, 1)
    const cEase = 1 - Math.pow(1 - coalesce, 3)

    const autoMorph = THREE.MathUtils.clamp((introElapsed.current - 1.75) / 1.15, 0, 1)
    const scrollMorph = THREE.MathUtils.clamp((12 - cameraZRef.current) / 4, 0, 1)
    const rawT = Math.max(autoMorph, scrollMorph)
    const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2
    const burst = Math.sin(t * Math.PI)

    const p = points.current.geometry.attributes.position
    const time = state.clock.elapsedTime
    for (let i = 0; i < from.length; i++) {
      const k = i * 3
      const drift = Math.sin(time * 0.95 + i * 0.03) * 0.014
      const bx = THREE.MathUtils.lerp(introScatter[i][0], from[i][0], cEase)
      const by = THREE.MathUtils.lerp(introScatter[i][1], from[i][1], cEase)
      const bz = THREE.MathUtils.lerp(introScatter[i][2], from[i][2], cEase)

      p.array[k] = THREE.MathUtils.lerp(bx, to[i][0], t) + scatter[i][0] * burst * 0.72
      p.array[k + 1] = THREE.MathUtils.lerp(by, to[i][1], t) + scatter[i][1] * burst * 0.62 + drift
      p.array[k + 2] = THREE.MathUtils.lerp(bz, to[i][2], t) + scatter[i][2] * burst * 0.75
    }
    p.needsUpdate = true
  })

  return (
    <points ref={points} geometry={geometry} position={[0, isMobile ? 1.55 : 1.02, 0]} scale={responsiveScale}>
      <pointsMaterial
        ref={matRef}
        color={isLight ? '#845612' : '#f2e6cf'}
        size={isLight ? 0.052 : 0.046}
        transparent
        opacity={0.96}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

function GlowingParticleHaloRing({ cameraZRef, isLight, reducedMotion }) {
  const groupRef = useRef()
  const ringPtsRef = useRef()
  const outerPtsRef = useRef()
  const orbitRingRef = useRef()
  const satRef = useRef()
  const torusMatRef = useRef()
  const ptsMatRef = useRef()
  const outerMatRef = useRef()
  const orbitMatRef = useRef()
  const glowMatRef = useRef()
  const spireMatRef = useRef()
  const glowTex = useRadialGlowTexture(
    isLight ? 'rgba(176,130,52,0.42)' : 'rgba(240,218,172,0.58)',
    isLight ? 'rgba(140,98,30,0.12)' : 'rgba(186,149,88,0.14)'
  )

  const { innerGeo, outerGeo } = useMemo(() => {
    const g1 = new THREE.BufferGeometry()
    const pos1 = new Float32Array(1300 * 3)
    for (let i = 0; i < 1300; i++) {
      const a = (i / 1300) * Math.PI * 2
      const spread = (Math.random() - 0.5) * 0.45
      const r = 4.25 + spread * (Math.sin(a) > 0 ? 1.05 : 0.45)
      pos1[i * 3] = Math.cos(a) * r
      pos1[i * 3 + 1] = Math.sin(a) * r
      pos1[i * 3 + 2] = (Math.random() - 0.5) * 0.4
    }
    g1.setAttribute('position', new THREE.BufferAttribute(pos1, 3))

    const g2 = new THREE.BufferGeometry()
    const pos2 = new Float32Array(420 * 3)
    for (let i = 0; i < 420; i++) {
      const a = (i / 420) * Math.PI * 2
      const r = 4.55 + Math.random() * 0.9
      pos2[i * 3] = Math.cos(a) * r
      pos2[i * 3 + 1] = Math.sin(a) * r
      pos2[i * 3 + 2] = (Math.random() - 0.5) * 0.8
    }
    g2.setAttribute('position', new THREE.BufferAttribute(pos2, 3))

    return { innerGeo: g1, outerGeo: g2 }
  }, [])

  useEffect(() => {
    return () => {
      glowTex.dispose()
      innerGeo.dispose()
      outerGeo.dispose()
    }
  }, [glowTex, innerGeo, outerGeo])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const camZ = cameraZRef.current
    const frontDist = camZ - -38
    const dist = Math.abs(camZ - -26)
    const frontGate = THREE.MathUtils.clamp((frontDist - 4.5) / 4.5, 0, 1)
    const vis = frontDist > 4.5 ? THREE.MathUtils.clamp(1 - (dist - 8) / 14, 0, 1) * frontGate : 0
    groupRef.current.visible = vis > 0.01
    const t = state.clock.elapsedTime
    const pulse = reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * 1.1)

    if (torusMatRef.current) torusMatRef.current.opacity = 0.92 * vis
    if (ptsMatRef.current) ptsMatRef.current.opacity = 0.85 * vis
    if (outerMatRef.current) outerMatRef.current.opacity = 0.48 * vis * pulse
    if (orbitMatRef.current) orbitMatRef.current.opacity = 0.28 * vis
    if (glowMatRef.current) glowMatRef.current.opacity = (isLight ? 0.34 : 0.55) * vis * pulse
    if (spireMatRef.current) spireMatRef.current.opacity = (isLight ? 0.22 : 0.36) * vis

    if (!reducedMotion && vis > 0.01) {
      if (ringPtsRef.current) ringPtsRef.current.rotation.z += delta * 0.06
      if (outerPtsRef.current) outerPtsRef.current.rotation.z -= delta * 0.04
      if (orbitRingRef.current) orbitRingRef.current.rotation.y += delta * 0.18
      if (satRef.current) satRef.current.rotation.z = t * 0.55
    }
  })

  const ringColor = isLight ? '#7b561a' : '#f5e7ca'
  const spriteBlend = isLight ? THREE.NormalBlending : THREE.AdditiveBlending

  return (
    <group ref={groupRef} position={[0, -0.3, -38]}>
      <sprite scale={[13.5, 13.5, 1]} position={[0, 0, -0.4]}>
        <spriteMaterial
          ref={glowMatRef}
          map={glowTex}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={spriteBlend}
        />
      </sprite>
      <sprite scale={[2.6, 8.2, 1]} position={[0, 0.2, -0.2]}>
        <spriteMaterial
          ref={spireMatRef}
          map={glowTex}
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={spriteBlend}
        />
      </sprite>
      <mesh>
        <torusGeometry args={[4.25, 0.022, 12, 180]} />
        <meshBasicMaterial ref={torusMatRef} color={ringColor} transparent opacity={0.92} />
      </mesh>
      <mesh ref={orbitRingRef} rotation={[1.25, 0.35, 0]}>
        <torusGeometry args={[4.7, 0.009, 8, 140]} />
        <meshBasicMaterial ref={orbitMatRef} color="#a67c32" transparent opacity={0.28} />
      </mesh>

      <group ref={satRef}>
        {[0, 1, 2, 3].map((i) => {
          const a = (i * Math.PI) / 2
          return (
            <mesh key={i} position={[Math.cos(a) * 4.25, Math.sin(a) * 4.25, 0]}>
              <sphereGeometry args={[0.075, 12, 12]} />
              <meshBasicMaterial color={ringColor} />
            </mesh>
          )
        })}
      </group>

      <points ref={ringPtsRef} geometry={innerGeo}>
        <pointsMaterial
          ref={ptsMatRef}
          color={ringColor}
          size={0.046}
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <points ref={outerPtsRef} geometry={outerGeo}>
        <pointsMaterial
          ref={outerMatRef}
          color="#a67c32"
          size={0.034}
          transparent
          opacity={0.48}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  )
}

function SpotlightBeam({ position, opacityRef, themeMixRef, isLight }) {
  const matRef = useRef()
  const uniforms = useMemo(
    () => ({ uOpacity: { value: 0 }, uTime: { value: 0 }, uLightMix: { value: 0 } }),
    []
  )

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uOpacity.value = opacityRef.current
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime
      matRef.current.uniforms.uLightMix.value = themeMixRef.current
    }
  })

  return (
    <mesh position={position}>
      <coneGeometry args={[3.1, 11.2, 32, 1, true]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={isLight ? THREE.NormalBlending : THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uOpacity;
          uniform float uTime;
          uniform float uLightMix;
          varying vec2 vUv;
          void main() {
            float vertical = pow(vUv.y, 1.38);
            float shimmer = 0.72 + 0.28 * sin(vUv.x * 12.566 + uTime * 0.65);
            vec3 col = mix(vec3(0.88, 0.76, 0.52), vec3(0.66, 0.48, 0.19), uLightMix);
            float strength = mix(0.22, 0.16, uLightMix);
            gl_FragColor = vec4(col, vertical * shimmer * strength * uOpacity);
          }
        `}
      />
    </mesh>
  )
}

function ProjectTablet({
  project,
  position,
  rotY,
  cameraZRef,
  themeMixRef,
  pointer,
  isLight,
  isMobile,
  reducedMotion
}) {
  const outerRef = useRef()
  const innerRef = useRef()
  const haloRef = useRef()
  const rippleRef = useRef()
  const rippleMatRef = useRef()
  const opacityRef = useRef(0)
  const slabMatRef = useRef()
  const edgeMatRef = useRef()
  const haloMatRef = useRef()
  const texture = useProjectSlabTexture(project, isLight)

  useFrame((state, delta) => {
    if (!outerRef.current) return
    const dt = Math.min(delta, 0.05)
    const camZ = cameraZRef.current
    const distToTablet = camZ - position[2]
    let vis = 0
    if (distToTablet > 5 && distToTablet <= 40) {
      vis = distToTablet <= 14
        ? THREE.MathUtils.clamp((distToTablet - 5) / 5.5, 0, 1)
        : THREE.MathUtils.clamp(1 - (distToTablet - 14) / 24, 0.12, 1)
      if (distToTablet > 32) {
        vis *= THREE.MathUtils.clamp(1 - (distToTablet - 32) / 8, 0, 1)
      }
    }

    opacityRef.current = vis
    outerRef.current.visible = vis > 0.01
    if (slabMatRef.current) slabMatRef.current.opacity = vis
    if (edgeMatRef.current) edgeMatRef.current.opacity = 0.34 * vis
    if (haloMatRef.current) haloMatRef.current.opacity = 0.28 * vis

    if (rippleRef.current && rippleMatRef.current && !reducedMotion && vis > 0.2) {
      const wave = (state.clock.elapsedTime * 0.45 + Number(project.number) * 0.3) % 1
      const s = 0.8 + wave * 1.15
      rippleRef.current.scale.set(s, s, 1)
      rippleMatRef.current.opacity = (1 - wave) * 0.42 * vis
    }

    if (innerRef.current && !reducedMotion && vis > 0.01) {
      const t = state.clock.elapsedTime
      const px = !isMobile && pointer?.current ? pointer.current.x : 0
      const py = !isMobile && pointer?.current ? pointer.current.y : 0
      innerRef.current.position.y = position[1] + Math.sin(t * 0.85 + Number(project.number)) * 0.09
      innerRef.current.rotation.y = THREE.MathUtils.damp(
        innerRef.current.rotation.y,
        rotY + Math.sin(t * 0.55 + Number(project.number)) * 0.04 + px * 0.1,
        4,
        dt
      )
      innerRef.current.rotation.x = THREE.MathUtils.damp(innerRef.current.rotation.x, -py * 0.055, 4, dt)
      if (haloRef.current) {
        haloRef.current.rotation.z = t * 0.35
      }
    }
  })

  return (
    <group ref={outerRef} position={[position[0], 0, position[2]]}>
      <SpotlightBeam
        position={[0, 2.8, 0]}
        opacityRef={opacityRef}
        themeMixRef={themeMixRef}
        isLight={isLight}
      />
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.94, 0]}>
        <ringGeometry args={[1.65, 1.72, 64]} />
        <meshBasicMaterial
          ref={rippleMatRef}
          color={isLight ? '#7b561a' : '#eed7a1'}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group
        ref={innerRef}
        position={[0, position[1], 0]}
        rotation={[0, rotY, 0]}
        scale={isMobile ? 0.78 : 1}
      >
        <mesh ref={haloRef} position={[0, 0, -0.18]}>
          <torusGeometry args={[2.35, 0.01, 8, 96]} />
          <meshBasicMaterial
            ref={haloMatRef}
            color={isLight ? '#8a6423' : '#d6b779'}
            transparent
            opacity={0.28}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[2.75, 3.6, 0.09]} />
          <meshStandardMaterial
            color={isLight ? '#dfd4be' : '#100f0c'}
            metalness={isLight ? 0.35 : 0.82}
            roughness={isLight ? 0.38 : 0.26}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[2.79, 3.64, 0.06]} />
          <meshBasicMaterial
            ref={edgeMatRef}
            color={isLight ? '#7b561a' : '#e5c98f'}
            wireframe
            transparent
            opacity={0.34}
          />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <planeGeometry args={[2.68, 3.5]} />
          <meshBasicMaterial ref={slabMatRef} map={texture} transparent opacity={1} />
        </mesh>
      </group>
    </group>
  )
}

function ToolkitNeuralSphere({
  cameraZRef,
  isLight,
  isMobile,
  reducedMotion,
  skillLabelRefs,
  activeSkillCategory,
  skillCategories
}) {
  const outerRef = useRef()
  const groupRef = useRef()
  const gyroRef = useRef()
  const nodesRef = useRef()
  const pulsesRef = useRef()
  const wireMatRef = useRef()
  const ringMatRef = useRef()
  const gyroMatRef = useRef()
  const lineMatRef = useRef()
  const nodeMatRef = useRef()
  const pulseMatRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const worldVec = useMemo(() => new THREE.Vector3(), [])

  const centerPos = useMemo(
    () => new THREE.Vector3(isMobile ? 0 : 2.1, 0.25, -225),
    [isMobile]
  )

  const { nodes, edges, lineGeo, skillAnchors } = useMemo(() => {
    const pts = Array.from({ length: 24 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 24)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const r = 2.0 + (i % 3) * 0.52
      return new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r * 0.78,
        Math.sin(phi) * Math.sin(theta) * r
      )
    })
    const lines = []
    const edgePairs = []
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 2.25) {
          lines.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z)
          edgePairs.push([pts[i], pts[j]])
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
    const anchors = skills.map((_, i) => pts[(i * 3) % pts.length].clone())
    return { nodes: pts, edges: edgePairs, lineGeo: g, skillAnchors: anchors }
  }, [])

  useEffect(() => () => lineGeo.dispose(), [lineGeo])

  useEffect(() => {
    if (!nodesRef.current) return
    nodes.forEach((p, i) => {
      dummy.position.copy(p)
      dummy.scale.setScalar(i % 3 === 0 ? 0.068 : 0.042)
      dummy.updateMatrix()
      nodesRef.current.setMatrixAt(i, dummy.matrix)
    })
    nodesRef.current.instanceMatrix.needsUpdate = true
  }, [nodes, dummy])

  const pulseCount = Math.min(edges.length, 16)

  useFrame((state, delta) => {
    if (!groupRef.current || !outerRef.current) return
    const dist = Math.abs(cameraZRef.current - -214)
    const vis = THREE.MathUtils.clamp(1 - (dist - 10) / 14, 0, 1)
    outerRef.current.visible = vis > 0.01

    if (wireMatRef.current) wireMatRef.current.opacity = 0.48 * vis
    if (ringMatRef.current) ringMatRef.current.opacity = 0.36 * vis
    if (gyroMatRef.current) gyroMatRef.current.opacity = 0.3 * vis
    if (lineMatRef.current) lineMatRef.current.opacity = 0.36 * vis
    if (nodeMatRef.current) nodeMatRef.current.opacity = vis
    if (pulseMatRef.current) pulseMatRef.current.opacity = 0.92 * vis

    if (!reducedMotion && vis > 0.01) {
      const t = state.clock.elapsedTime
      groupRef.current.rotation.y += delta * 0.16
      groupRef.current.rotation.x = Math.sin(t * 0.28) * 0.11
      if (gyroRef.current) {
        gyroRef.current.rotation.x += delta * 0.25
        gyroRef.current.rotation.z -= delta * 0.18
      }

      if (pulsesRef.current && pulseCount > 0) {
        for (let i = 0; i < pulseCount; i++) {
          const [a, b] = edges[(i * 3) % edges.length]
          const u = (t * 0.7 + i * 0.21) % 1
          dummy.position.lerpVectors(a, b, u)
          dummy.scale.setScalar(0.044)
          dummy.updateMatrix()
          pulsesRef.current.setMatrixAt(i, dummy.matrix)
        }
        pulsesRef.current.instanceMatrix.needsUpdate = true
      }
    }

    const activeItems = activeSkillCategory
      ? skillCategories.find((c) => c.label === activeSkillCategory)?.items || []
      : null

    skillAnchors.forEach((anchor, i) => {
      const el = skillLabelRefs?.current?.[i]
      if (!el) return
      if (vis <= 0.16) {
        el.style.opacity = '0'
        return
      }
      worldVec.copy(anchor).applyMatrix4(groupRef.current.matrixWorld)
      worldVec.project(state.camera)
      const padX = isMobile ? 60 : 96
      const rawX = (worldVec.x * 0.5 + 0.5) * state.size.width
      const rawY = (-worldVec.y * 0.5 + 0.5) * state.size.height
      const x = Math.max(padX, Math.min(state.size.width - padX, rawX))
      const y = Math.max(88, Math.min(isMobile ? state.size.height * 0.55 : state.size.height - 96, rawY))
      const isLit = !activeItems || activeItems.includes(skills[i])
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
      el.style.opacity = String((isLit ? 0.94 : 0.28) * vis)
      el.classList.toggle('is-highlighted', Boolean(activeItems && isLit))
    })
  })

  const accent = isLight ? '#725016' : '#e6cc93'

  return (
    <group ref={outerRef}>
      <group
        ref={groupRef}
        position={[centerPos.x, isMobile ? 0.95 : centerPos.y, centerPos.z]}
        scale={isMobile ? 0.66 : 1}
      >
        <mesh>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshBasicMaterial ref={wireMatRef} color={accent} wireframe transparent opacity={0.48} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.75, 0.008, 8, 120]} />
          <meshBasicMaterial ref={ringMatRef} color={accent} transparent opacity={0.36} />
        </mesh>
        <mesh ref={gyroRef} rotation={[0.9, 0.4, 0]}>
          <torusGeometry args={[2.1, 0.007, 8, 120]} />
          <meshBasicMaterial ref={gyroMatRef} color={accent} transparent opacity={0.3} />
        </mesh>
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial ref={lineMatRef} color={accent} transparent opacity={0.36} />
        </lineSegments>
        <instancedMesh ref={nodesRef} args={[null, null, nodes.length]}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial ref={nodeMatRef} color={isLight ? '#231b10' : '#f8e9c9'} transparent opacity={1} />
        </instancedMesh>
        {pulseCount > 0 && (
          <instancedMesh ref={pulsesRef} args={[null, null, pulseCount]}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial ref={pulseMatRef} color={isLight ? '#a67525' : '#fff7df'} transparent opacity={0.92} />
          </instancedMesh>
        )}
      </group>
    </group>
  )
}

function NumberMonoliths({ cameraZRef, isLight, isMobile, reducedMotion, metricLabelRefs }) {
  const outerRef = useRef()
  const barRefs = useRef([])
  const ringMatRef = useRef()
  const pulseRingRef = useRef()
  const pulseRingMatRef = useRef()
  const capMatRefs = useRef([])
  const worldVec = useMemo(() => new THREE.Vector3(), [])
  const xPositions = isMobile ? [-1.52, -0.5, 0.5, 1.52] : [-3.15, -1.05, 1.05, 3.15]

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const camZ = cameraZRef.current
    const dist = Math.abs(camZ - -254)
    const vis = THREE.MathUtils.clamp(1 - (dist - 10) / 14, 0, 1)
    if (outerRef.current) outerRef.current.visible = vis > 0.01
    if (ringMatRef.current) ringMatRef.current.opacity = 0.5 * vis

    if (pulseRingRef.current && pulseRingMatRef.current && !reducedMotion) {
      const wave = (state.clock.elapsedTime * 0.42) % 1
      const s = 0.75 + wave * 0.55
      pulseRingRef.current.scale.set(s, s, 1)
      pulseRingMatRef.current.opacity = (1 - wave) * 0.34 * vis
    }

    const active = dist < 22
    metrics.forEach((m, i) => {
      const barGroup = barRefs.current[i]
      if (!barGroup) return
      const targetScale = active || reducedMotion ? 1 : 0.14
      barGroup.scale.y = THREE.MathUtils.damp(barGroup.scale.y, targetScale, 7.2, dt)
      if (capMatRefs.current[i]) capMatRefs.current[i].opacity = vis

      const el = metricLabelRefs?.current?.[i]
      if (!el) return
      if (vis <= 0.34) {
        el.style.opacity = '0'
        return
      }
      const mobileStagger = isMobile && i % 2 === 1 ? 0.65 : 0.08
      const topY = -2.0 + m.height * barGroup.scale.y + 0.5 + mobileStagger
      worldVec.set(xPositions[i], topY, -265)
      worldVec.project(state.camera)
      const padX = isMobile ? 52 : 84
      const rawX = (worldVec.x * 0.5 + 0.5) * state.size.width
      const rawY = (-worldVec.y * 0.5 + 0.5) * state.size.height
      const x = Math.max(padX, Math.min(state.size.width - padX, rawX))
      const y = Math.max(94, Math.min(isMobile ? state.size.height * 0.68 : state.size.height - 110, rawY))
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
      el.style.opacity = String(vis)
    })
  })

  return (
    <group ref={outerRef} position={[0, -2.0, -265]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[isMobile ? 2.8 : 4.3, isMobile ? 2.84 : 4.35, 96]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={isLight ? '#7b561a' : '#e6ca8f'}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[isMobile ? 2.8 : 4.3, isMobile ? 2.85 : 4.38, 96]} />
        <meshBasicMaterial
          ref={pulseRingMatRef}
          color={isLight ? '#9c7026' : '#fff0cc'}
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>

      {metrics.map((m, i) => (
        <group
          key={m.label}
          ref={(el) => (barRefs.current[i] = el)}
          position={[xPositions[i], 0, 0]}
        >
          <mesh position={[0, m.height / 2, 0]}>
            <boxGeometry args={[isMobile ? 0.36 : 0.48, m.height, isMobile ? 0.36 : 0.48]} />
            <meshStandardMaterial
              color={isLight ? '#d8c5a0' : '#15120e'}
              emissive={isLight ? '#8a6423' : '#5c4623'}
              emissiveIntensity={isLight ? 0.22 : 0.26}
              metalness={isLight ? 0.42 : 0.85}
              roughness={isLight ? 0.34 : 0.22}
            />
          </mesh>
          <mesh position={[0, m.height + 0.03, 0]}>
            <boxGeometry args={[isMobile ? 0.38 : 0.5, 0.06, isMobile ? 0.38 : 0.5]} />
            <meshBasicMaterial
              ref={(el) => (capMatRefs.current[i] = el)}
              color={isLight ? '#7b561a' : '#fff3d6'}
              transparent
              opacity={1}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function drawCertificatePlaqueCanvas(canvas, cert, img, isLight = false) {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')

  if (isLight) {
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#fdfaf3')
    bg.addColorStop(0.55, '#f5efe2')
    bg.addColorStop(1, '#eae0cc')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(123, 86, 26, 0.56)'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.strokeStyle = 'rgba(123, 86, 26, 0.24)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(22, 22, w - 44, h - 44)
  } else {
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#181510')
    bg.addColorStop(0.55, '#0e0c09')
    bg.addColorStop(1, '#080706')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    const glow = ctx.createRadialGradient(w / 2, 140, 14, w / 2, 140, 320)
    glow.addColorStop(0, 'rgba(230, 202, 143, 0.2)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(230, 202, 143, 0.54)'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.strokeStyle = 'rgba(230, 202, 143, 0.22)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(22, 22, w - 44, h - 44)
  }

  ctx.fillStyle = isLight ? '#7b561a' : '#d6b779'
  ctx.font = '600 18px monospace'
  ctx.fillText(`${cert.number}  ·  ${cert.badge.toUpperCase()}`, 42, 62)

  ctx.textAlign = 'right'
  ctx.fillStyle = isLight ? '#5d503d' : '#b2a690'
  ctx.fillText(cert.date.toUpperCase(), w - 42, 62)
  ctx.textAlign = 'left'

  if (img) {
    const bx = 42
    const by = 86
    const bw = w - 84
    const bh = 310
    ctx.fillStyle = isLight ? '#ede4d2' : '#14120f'
    ctx.fillRect(bx, by, bw, bh)
    const scale = Math.min(bw / img.width, bh / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh)
    ctx.strokeStyle = isLight ? 'rgba(123, 86, 26, 0.36)' : 'rgba(214, 183, 121, 0.32)'
    ctx.lineWidth = 2
    ctx.strokeRect(bx, by, bw, bh)
  } else {
    // Editorial seal emblem for PDF certificates
    const cx = w / 2
    const cy = 225
    const r = 74
    ctx.strokeStyle = isLight ? 'rgba(123, 86, 26, 0.45)' : 'rgba(230, 202, 143, 0.48)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, r - 12, 0, Math.PI * 2)
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = isLight ? '#7b561a' : '#e6ca8f'
    ctx.font = 'italic 36px Georgia, serif'
    ctx.fillText('EV', cx, cy + 8)
    ctx.font = '500 13px monospace'
    ctx.fillText(cert.category.toUpperCase(), cx, cy + 34)
    ctx.textAlign = 'left'
  }

  ctx.fillStyle = isLight ? '#1b1711' : '#f5eee0'
  ctx.font = '600 28px Georgia, serif'
  const words = cert.title.split(' ')
  let line = ''
  let y = img ? 446 : 368
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > w - 84) {
      ctx.fillText(line, 42, y)
      y += 34
      line = word
    } else {
      line = test
    }
  })
  if (line) ctx.fillText(line, 42, y)

  ctx.fillStyle = isLight ? '#5d503d' : '#c0b49d'
  ctx.font = '400 17px sans-serif'
  ctx.fillText(cert.issuer, 42, Math.min(y + 40, h - 54), w - 84)

  ctx.fillStyle = isLight ? '#7b561a' : '#e6ca8f'
  ctx.font = '500 15px monospace'
  ctx.fillText(cert.certId || cert.category, 42, h - 26, w - 84)
}

function useCertificatePlaqueTexture(cert, isLight) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 680
    canvas.height = 520
    drawCertificatePlaqueCanvas(canvas, cert, null, isLight)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true

    if (cert.fileType === 'image' && cert.file) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        drawCertificatePlaqueCanvas(canvas, cert, img, isLight)
        tex.needsUpdate = true
      }
      img.src = cert.file
    }

    return tex
  }, [cert, isLight])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function FlyThroughPortals({ cameraZRef, pointer, isLight, isMobile, reducedMotion, activeCertificate }) {
  const outerRef = useRef()
  const groupRef = useRef()
  const streamRef = useRef()
  const streamMatRef = useRef()
  const matRefs = useRef([])
  const plaqueGroupRef = useRef()
  const plaqueMatRef = useRef()
  const plaqueFrameMatRef = useRef()
  const plaqueTex = useCertificatePlaqueTexture(activeCertificate, isLight)
  const portalZ = [-302, -318, -334]
  const xOffset = isMobile ? 0 : 1.55

  const buildPortalFrame = (w, h) => {
    const hw = w / 2
    const hh = h / 2
    const pts = [
      new THREE.Vector3(-hw, -hh, 0),
      new THREE.Vector3(-hw, hh, 0),
      new THREE.Vector3(-hw, hh, 0),
      new THREE.Vector3(hw, hh, 0),
      new THREE.Vector3(hw, hh, 0),
      new THREE.Vector3(hw, -hh, 0)
    ]
    return new THREE.BufferGeometry().setFromPoints(pts)
  }

  const frameGeos = useMemo(
    () => [buildPortalFrame(4.1, 4.4), buildPortalFrame(5.1, 5.2), buildPortalFrame(6.1, 6.0)],
    []
  )

  const streamGeo = useMemo(() => {
    const count = 110
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 4.0
      pos[i * 3 + 1] = (Math.random() - 0.5) * 3.8
      pos[i * 3 + 2] = -Math.random() * 42
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])

  useEffect(() => {
    return () => {
      frameGeos.forEach((g) => g.dispose())
      streamGeo.dispose()
    }
  }, [frameGeos, streamGeo])

  useFrame((state, delta) => {
    if (!outerRef.current || !groupRef.current) return
    const camZ = cameraZRef.current
    const vis = THREE.MathUtils.clamp(1 - Math.max(0, Math.abs(camZ - -312) - 24) / 14, 0, 1)
    outerRef.current.visible = vis > 0.01

    matRefs.current.forEach((mat, idx) => {
      if (!mat) return
      const ringIdx = idx % 3
      const baseOp = ringIdx === 0 ? 0.95 : 0.42 - ringIdx * 0.1
      mat.opacity = baseOp * vis
    })
    if (streamMatRef.current) streamMatRef.current.opacity = 0.72 * vis
    if (plaqueGroupRef.current && plaqueMatRef.current) {
      const frontDist = camZ - -303
      const plaqueVis = frontDist > 5 ? vis * THREE.MathUtils.clamp((frontDist - 5) / 5, 0, 1) : 0
      plaqueGroupRef.current.visible = plaqueVis > 0.01
      plaqueMatRef.current.opacity = plaqueVis
      if (plaqueFrameMatRef.current) plaqueFrameMatRef.current.opacity = 0.42 * plaqueVis
      if (!reducedMotion && plaqueVis > 0.01) {
        const t = state.clock.elapsedTime
        const px = !isMobile && pointer?.current ? pointer.current.x : 0
        const py = !isMobile && pointer?.current ? pointer.current.y : 0
        plaqueGroupRef.current.position.y = (isMobile ? 0.92 : 0.28) + Math.sin(t * 0.9) * 0.08
        plaqueGroupRef.current.rotation.y = THREE.MathUtils.damp(
          plaqueGroupRef.current.rotation.y,
          (isMobile ? 0 : -0.18) + px * 0.12,
          4,
          Math.min(delta, 0.05)
        )
        plaqueGroupRef.current.rotation.x = THREE.MathUtils.damp(
          plaqueGroupRef.current.rotation.x,
          -py * 0.06,
          4,
          Math.min(delta, 0.05)
        )
      }
    }

    if (!reducedMotion && vis > 0.01) {
      const t = state.clock.elapsedTime
      groupRef.current.children.forEach((child, i) => {
        child.rotation.z = Math.sin(t * 0.32 + i * 0.8) * 0.016
      })
      if (streamRef.current) {
        const arr = streamRef.current.geometry.attributes.position.array
        for (let i = 2; i < arr.length; i += 3) {
          arr[i] += delta * 11
          if (arr[i] > 2) arr[i] = -40
        }
        streamRef.current.geometry.attributes.position.needsUpdate = true
      }
    }
  })

  return (
    <group ref={outerRef}>
      <group ref={groupRef}>
        {portalZ.map((z, pIdx) => (
          <group key={z} position={[xOffset, 0.25, z]}>
            {frameGeos.map((geo, i) => (
              <lineSegments key={i} geometry={geo} position={[0, 0, -i * 1.4]}>
                <lineBasicMaterial
                  ref={(el) => (matRefs.current[pIdx * 3 + i] = el)}
                  color={i === 0 ? (isLight ? '#6e4e18' : '#fff2cf') : '#b88f4a'}
                  transparent
                  opacity={i === 0 ? 0.95 : 0.42 - i * 0.1}
                />
              </lineSegments>
            ))}
          </group>
        ))}
      </group>
      <points ref={streamRef} geometry={streamGeo} position={[xOffset, 0.25, -298]}>
        <pointsMaterial
          ref={streamMatRef}
          color={isLight ? '#7a561a' : '#fff1cf'}
          size={0.05}
          transparent
          opacity={0.72}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <group
        ref={plaqueGroupRef}
        position={[isMobile ? 0 : 1.75, isMobile ? 1.18 : 0.28, -303]}
        rotation={[0, isMobile ? 0 : -0.18, 0]}
        scale={isMobile ? 0.72 : 1}
      >
        <mesh>
          <boxGeometry args={[3.48, 2.66, 0.08]} />
          <meshStandardMaterial
            color={isLight ? '#dfd4be' : '#100f0c'}
            metalness={isLight ? 0.35 : 0.8}
            roughness={isLight ? 0.38 : 0.28}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[3.52, 2.7, 0.05]} />
          <meshBasicMaterial
            ref={plaqueFrameMatRef}
            color={isLight ? '#7b561a' : '#e6ca8f'}
            wireframe
            transparent
            opacity={0.42}
          />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[3.4, 2.58]} />
          <meshBasicMaterial ref={plaqueMatRef} map={plaqueTex} transparent opacity={1} />
        </mesh>
      </group>
    </group>
  )
}

function FocusCards3D({ cameraZRef, pointer, isLight, isMobile, reducedMotion, activeCardIndex }) {
  const outerRef = useRef()
  const orbitRef = useRef()
  const starRef = useRef()
  const gyroARef = useRef()
  const gyroBRef = useRef()
  const glowMatRef = useRef()
  const ringMatRef = useRef()
  const gyroAMatRef = useRef()
  const gyroBMatRef = useRef()
  const cardMatRefs = useRef([])
  const starMatRef = useRef()
  const glowTex = useRadialGlowTexture(
    isLight ? 'rgba(176,130,52,0.42)' : 'rgba(255,236,192,0.75)',
    isLight ? 'rgba(140,98,30,0.14)' : 'rgba(196,154,82,0.22)'
  )
  const starGeo = useMemo(() => buildFourPointStarGeometry(), [])

  const cardTextures = useMemo(
    () => [
      createFocusCardTexture('01 / ML', 'Regression & Prediction', 'Python · Pandas · Scikit-learn', 'chrome', isLight),
      createFocusCardTexture('02 / NLP', 'NLP & Chat Systems', 'Spam Classifier · AI Chatbot', 'ribbed', isLight),
      createFocusCardTexture('03 / CV', 'Real-Time Vision', 'OpenCV · Face Detection', 'dark', isLight),
      createFocusCardTexture('04 / SYS', 'Robotics & Cyber', '2TN Naval Cadet · AIML', 'ribbed', isLight)
    ],
    [isLight]
  )

  useEffect(() => {
    return () => {
      glowTex.dispose()
      starGeo.dispose()
      cardTextures.forEach((t) => t.dispose())
    }
  }, [glowTex, starGeo, cardTextures])

  useFrame((state, delta) => {
    if (!outerRef.current) return
    const dt = Math.min(delta, 0.05)
    const camZ = cameraZRef.current
    const frontDist = camZ - -377
    const dist = Math.abs(camZ - -366)
    const frontGate = THREE.MathUtils.clamp((frontDist - 5.5) / 5.5, 0, 1)
    const vis = frontDist > 5.5 ? THREE.MathUtils.clamp(1 - (dist - 10) / 14, 0, 1) * frontGate : 0
    outerRef.current.visible = vis > 0.01

    if (glowMatRef.current) glowMatRef.current.opacity = (isLight ? 0.35 : 0.85) * vis
    if (ringMatRef.current) ringMatRef.current.opacity = 0.44 * vis
    if (gyroAMatRef.current) gyroAMatRef.current.opacity = 0.36 * vis
    if (gyroBMatRef.current) gyroBMatRef.current.opacity = 0.28 * vis
    if (starMatRef.current) starMatRef.current.opacity = vis
    cardMatRefs.current.forEach((m) => {
      if (m) m.opacity = vis
    })

    if (!reducedMotion && vis > 0.01) {
      const t = state.clock.elapsedTime
      if (starRef.current) {
        const px = !isMobile && pointer?.current ? pointer.current.x : 0
        const py = !isMobile && pointer?.current ? pointer.current.y : 0
        starRef.current.rotation.y += dt * 0.48
        starRef.current.rotation.x = THREE.MathUtils.damp(
          starRef.current.rotation.x,
          -0.2 + Math.sin(t * 0.6) * 0.14 + py * 0.28,
          4,
          dt
        )
        starRef.current.rotation.z = THREE.MathUtils.damp(
          starRef.current.rotation.z,
          0.16 - px * 0.22,
          4,
          dt
        )
      }
      if (gyroARef.current) gyroARef.current.rotation.y += dt * 0.42
      if (gyroBRef.current) gyroBRef.current.rotation.x -= dt * 0.35
      if (orbitRef.current) {
        if (activeCardIndex !== null) {
          const targetRot = -(activeCardIndex / cardTextures.length) * Math.PI * 2
          orbitRef.current.rotation.y = THREE.MathUtils.damp(
            orbitRef.current.rotation.y,
            targetRot,
            4,
            dt
          )
        } else {
          orbitRef.current.rotation.y += dt * 0.22
        }
        orbitRef.current.children.forEach((card, idx) => {
          card.position.y = Math.sin(t * 1.15 + idx * 1.4) * 0.1
        })
      }
    }
  })

  const radius = 2.75
  const spriteBlend = isLight ? THREE.NormalBlending : THREE.AdditiveBlending

  return (
    <group ref={outerRef} position={[0, isMobile ? 0.35 : -0.1, -377]} scale={isMobile ? 0.72 : 1}>
      <sprite scale={[6.2, 6.2, 1]} position={[0, 0, -0.4]}>
        <spriteMaterial
          ref={glowMatRef}
          map={glowTex}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={spriteBlend}
        />
      </sprite>

      <mesh ref={starRef} geometry={starGeo} scale={0.56}>
        <meshPhysicalMaterial
          ref={starMatRef}
          color={isLight ? '#d8b878' : '#241c12'}
          emissive={isLight ? '#9c742e' : '#8a6830'}
          emissiveIntensity={isLight ? 0.32 : 0.45}
          metalness={isLight ? 0.72 : 0.92}
          roughness={isLight ? 0.22 : 0.14}
          clearcoat={1}
          clearcoatRoughness={0.1}
          transparent
          opacity={1}
        />
      </mesh>
      <mesh ref={gyroARef} rotation={[0.5, 0.3, 0]}>
        <torusGeometry args={[1.35, 0.008, 8, 96]} />
        <meshBasicMaterial
          ref={gyroAMatRef}
          color={isLight ? '#7b561a' : '#d6b779'}
          transparent
          opacity={0.36}
        />
      </mesh>
      <mesh ref={gyroBRef} rotation={[-0.6, 0.2, 0.4]}>
        <torusGeometry args={[1.65, 0.006, 8, 96]} />
        <meshBasicMaterial
          ref={gyroBMatRef}
          color={isLight ? '#9c7026' : '#b98e46'}
          transparent
          opacity={0.28}
        />
      </mesh>
      <pointLight position={[2, 2.5, 3]} intensity={14} color="#fff2d2" distance={14} />

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.008, 8, 128]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={isLight ? '#7b561a' : '#e6ca8f'}
          transparent
          opacity={0.44}
        />
      </mesh>

      <group ref={orbitRef}>
        {cardTextures.map((tex, idx) => {
          const angle = (idx / cardTextures.length) * Math.PI * 2
          return (
            <mesh
              key={idx}
              position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
              rotation={[0, angle, 0]}
            >
              <boxGeometry args={[1.45, 1.88, 0.04]} />
              <meshBasicMaterial
                ref={(el) => (cardMatRefs.current[idx] = el)}
                map={tex}
                transparent
                opacity={1}
              />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

function LunarHorizon({ cameraZRef, isLight, isMobile, reducedMotion }) {
  const outerRef = useRef()
  const moonRef = useRef()
  const moonRingRef = useRef()
  const lineMatRef = useRef()
  const moonRingMatRef = useRef()
  const glowMatRef = useRef()
  const moonTex = useMoonSurfaceTexture()
  const glowTex = useRadialGlowTexture(
    isLight ? 'rgba(156,112,38,0.42)' : 'rgba(246,232,198,0.58)',
    isLight ? 'rgba(130,90,26,0.14)' : 'rgba(186,150,88,0.16)'
  )

  useEffect(() => {
    return () => {
      moonTex.dispose()
      glowTex.dispose()
    }
  }, [moonTex, glowTex])

  useFrame((state, delta) => {
    if (!outerRef.current) return
    const dist = Math.abs(cameraZRef.current - -408)
    const vis = THREE.MathUtils.clamp(1 - (dist - 12) / 14, 0, 1)
    outerRef.current.visible = vis > 0.01

    if (lineMatRef.current) {
      const shimmer = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 1.3)
      lineMatRef.current.opacity = 0.68 * vis * shimmer
    }
    if (moonRingMatRef.current) moonRingMatRef.current.opacity = 0.36 * vis
    if (glowMatRef.current) glowMatRef.current.opacity = (isLight ? 0.38 : 0.78) * vis
    if (!reducedMotion && vis > 0.01) {
      if (moonRef.current) moonRef.current.rotation.y += delta * 0.03
      if (moonRingRef.current) moonRingRef.current.rotation.z += delta * 0.08
    }
  })

  const spriteBlend = isLight ? THREE.NormalBlending : THREE.AdditiveBlending

  return (
    <group ref={outerRef} position={[0, 0, -422]}>
      <mesh position={[0, -1.25, -3]}>
        <planeGeometry args={[52, 0.07]} />
        <meshBasicMaterial
          ref={lineMatRef}
          color={isLight ? '#7b561a' : '#f1e6ce'}
          transparent
          opacity={0.68}
        />
      </mesh>

      <group position={[isMobile ? 0 : 2.9, isMobile ? 1.35 : 0.75, 0]}>
        <sprite scale={[14.5, 14.5, 1]} position={[0, 0, -1.2]}>
          <spriteMaterial
            ref={glowMatRef}
            map={glowTex}
            transparent
            opacity={0.78}
            depthWrite={false}
            blending={spriteBlend}
          />
        </sprite>
        <mesh ref={moonRef}>
          <sphereGeometry args={[isMobile ? 2.55 : 3.35, 48, 48]} />
          <meshStandardMaterial
            map={moonTex}
            color={isLight ? '#e8dcc4' : '#ffffff'}
            emissive={isLight ? '#9c7c48' : '#98825d'}
            emissiveIntensity={isLight ? 0.34 : 0.36}
            roughness={0.86}
            metalness={0.08}
          />
        </mesh>
        <mesh ref={moonRingRef} rotation={[1.25, 0.25, 0]}>
          <torusGeometry args={[isMobile ? 3.5 : 4.45, 0.014, 10, 140]} />
          <meshBasicMaterial
            ref={moonRingMatRef}
            color={isLight ? '#7b561a' : '#d6b779'}
            transparent
            opacity={0.36}
          />
        </mesh>
        <pointLight position={[-3, 2, 6]} intensity={24} color="#f5e8cc" distance={34} />
      </group>
    </group>
  )
}

export default function Universe({
  cameraTargetZRef,
  cameraTargetXRef,
  scrollVelocityRef,
  loaded,
  pointer,
  theme,
  isMobile,
  reducedMotion,
  skillLabelRefs,
  metricLabelRefs,
  activeSkillCategory,
  skillCategories,
  activeFocusCardIndex,
  activeCertificate
}) {
  const isLight = theme === 'light'
  const cameraZRef = useRef(12)
  const cameraXRef = useRef(0)
  const themeMixRef = useRef(isLight ? 1 : 0)
  const smoothPointer = useRef({ x: 0, y: 0 })
  const bgColorRef = useRef()
  const fogRef = useRef()

  const darkBg = useMemo(() => new THREE.Color('#080807'), [])
  const lightBg = useMemo(() => new THREE.Color('#f2eee5'), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime

    themeMixRef.current = THREE.MathUtils.damp(themeMixRef.current, isLight ? 1 : 0, 5, dt)
    if (bgColorRef.current) {
      bgColorRef.current.lerpColors(darkBg, lightBg, themeMixRef.current)
    }
    if (fogRef.current) {
      fogRef.current.color.lerpColors(darkBg, lightBg, themeMixRef.current)
    }

    const dampSpeed = reducedMotion ? 16 : 7.0
    cameraZRef.current = THREE.MathUtils.damp(
      cameraZRef.current,
      cameraTargetZRef.current,
      dampSpeed,
      dt
    )
    cameraXRef.current = THREE.MathUtils.damp(
      cameraXRef.current,
      cameraTargetXRef.current,
      5.5,
      dt
    )

    const aspect = state.size.width / Math.max(1, state.size.height)
    const baseFov = aspect < 0.72 ? 64 : aspect < 1.05 ? 56 : 48

    if (scrollVelocityRef) {
      scrollVelocityRef.current = THREE.MathUtils.damp(scrollVelocityRef.current, 0, 5, dt)
      const warpBoost = reducedMotion ? 0 : Math.min(7.5, Math.abs(scrollVelocityRef.current) * 0.09)
      state.camera.fov = THREE.MathUtils.damp(state.camera.fov, baseFov + warpBoost, 5, dt)
      state.camera.updateProjectionMatrix()
    } else if (Math.abs(state.camera.fov - baseFov) > 0.1) {
      state.camera.fov = THREE.MathUtils.damp(state.camera.fov, baseFov, 5, dt)
      state.camera.updateProjectionMatrix()
    }

    const px = !isMobile && !reducedMotion && pointer?.current ? pointer.current.x : 0
    const py = !isMobile && !reducedMotion && pointer?.current ? pointer.current.y : 0
    smoothPointer.current.x = THREE.MathUtils.damp(smoothPointer.current.x, px, 4, dt)
    smoothPointer.current.y = THREE.MathUtils.damp(smoothPointer.current.y, py, 4, dt)

    const idleX = reducedMotion ? 0 : Math.sin(t * 0.25) * 0.22
    const idleY = reducedMotion ? 0 : Math.cos(t * 0.21) * 0.12

    state.camera.position.x = cameraXRef.current + idleX + smoothPointer.current.x * 0.55
    state.camera.position.y = 0.18 + idleY + smoothPointer.current.y * 0.3
    state.camera.position.z = cameraZRef.current
    state.camera.lookAt(
      cameraXRef.current * 0.65 + smoothPointer.current.x * 0.24,
      0.08 + smoothPointer.current.y * 0.16,
      cameraZRef.current - 12
    )
  })

  const slabPositions = [
    { pos: [isMobile ? 0 : -2.45, isMobile ? 1.08 : 0.15, -77], rotY: isMobile ? 0 : 0.22 },
    { pos: [isMobile ? 0 : 2.45, isMobile ? 1.08 : 0.15, -105], rotY: isMobile ? 0 : -0.22 },
    { pos: [isMobile ? 0 : -2.45, isMobile ? 1.08 : 0.15, -133], rotY: isMobile ? 0 : 0.22 },
    { pos: [isMobile ? 0 : 2.45, isMobile ? 1.08 : 0.15, -161], rotY: isMobile ? 0 : -0.22 },
    { pos: [isMobile ? 0 : -2.45, isMobile ? 1.08 : 0.15, -189], rotY: isMobile ? 0 : 0.22 }
  ]

  return (
    <group>
      <color ref={bgColorRef} attach="background" args={[isLight ? '#f2eee5' : '#080807']} />
      <fog ref={fogRef} attach="fog" args={[isLight ? '#f2eee5' : '#080807', 10, 46]} />

      <ambientLight intensity={isLight ? 0.9 : 0.48} color="#f1e4c9" />
      <pointLight position={[0, 5, 6]} color="#e5c78a" intensity={22} distance={34} />
      <pointLight position={[0, 4, -261]} color="#e5c78a" intensity={26} distance={32} />

      <UniverseStars
        count={isMobile ? 1000 : 2600}
        themeMixRef={themeMixRef}
        reducedMotion={reducedMotion}
      />
      <GoldenEmbers
        count={isMobile ? 340 : 920}
        themeMixRef={themeMixRef}
        reducedMotion={reducedMotion}
      />
      <PeripheralSpaceShards
        cameraZRef={cameraZRef}
        isLight={isLight}
        reducedMotion={reducedMotion}
      />
      <WarpStreaks
        cameraZRef={cameraZRef}
        scrollVelocityRef={scrollVelocityRef}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
      <MeteorShower cameraZRef={cameraZRef} isLight={isLight} reducedMotion={reducedMotion} />
      <MistCloudSea
        cameraZRef={cameraZRef}
        themeMixRef={themeMixRef}
        reducedMotion={reducedMotion}
      />

      <ParticleWord
        cameraZRef={cameraZRef}
        loaded={loaded}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
      <GlowingParticleHaloRing
        cameraZRef={cameraZRef}
        isLight={isLight}
        reducedMotion={reducedMotion}
      />

      {projects.map((p, idx) => (
        <ProjectTablet
          key={p.number}
          project={p}
          position={slabPositions[idx].pos}
          rotY={slabPositions[idx].rotY}
          cameraZRef={cameraZRef}
          themeMixRef={themeMixRef}
          pointer={pointer}
          isLight={isLight}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
        />
      ))}

      <ToolkitNeuralSphere
        cameraZRef={cameraZRef}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        skillLabelRefs={skillLabelRefs}
        activeSkillCategory={activeSkillCategory}
        skillCategories={skillCategories}
      />

      <NumberMonoliths
        cameraZRef={cameraZRef}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        metricLabelRefs={metricLabelRefs}
      />

      <FlyThroughPortals
        cameraZRef={cameraZRef}
        pointer={pointer}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        activeCertificate={activeCertificate}
      />
      <FocusCards3D
        cameraZRef={cameraZRef}
        pointer={pointer}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        activeCardIndex={activeFocusCardIndex}
      />
      <LunarHorizon
        cameraZRef={cameraZRef}
        isLight={isLight}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
    </group>
  )
}
