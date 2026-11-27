import React, { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { profile } from '../data'

function ParticleWord({ progress, loaded }) {
  const points = useRef()
  const introElapsed = useRef(0)
  const { viewport } = useThree()

  const { from, to, scatter } = useMemo(() => {
    const sampleWord = (word, maxWidthPx = 1420) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = 300
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      let fontSize = 185
      ctx.font = `800 ${fontSize}px Inter, Arial, sans-serif`
      while (ctx.measureText(word).width > maxWidthPx && fontSize > 60) {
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

    const a = sampleWord('PORTFOLIO', 1320)
    const b = sampleWord((profile.heroName || profile.name).toUpperCase(), 1480)
    const count = Math.min(Math.max(a.length, b.length), 6500)

    const pad = (arr, target) => {
      const out = []
      for (let i = 0; i < target; i++) {
        out.push(arr[i % arr.length])
      }
      return out
    }

    const fromPts = pad(a, count)
    const toPts = pad(b, count)
    const scatterPts = Array.from({ length: count }, () => [
      (Math.random() - 0.5) * 4.5,
      (Math.random() - 0.5) * 2.4,
      (Math.random() - 0.5) * 3.8
    ])

    return { from: fromPts, to: toPts, scatter: scatterPts }
  }, [])

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const positions = new Float32Array(from.length * 3)
    for (let i = 0; i < from.length; i++) {
      positions[i * 3] = from[i][0]
      positions[i * 3 + 1] = from[i][1]
      positions[i * 3 + 2] = from[i][2]
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [from])

  // Scale cleanly to viewport width so the glowing name frames wide behind the portrait
  const responsiveScale = useMemo(() => {
    const targetSpan = Math.min(viewport.width * 0.9, 15.8)
    return THREE.MathUtils.clamp(targetSpan / 14.8, 0.36, 1.12)
  }, [viewport.width])

  useFrame((state, delta) => {
    if (!points.current) return
    if (loaded) {
      introElapsed.current = Math.min(introElapsed.current + delta, 10)
    }

    // Automatic video-style morph: hold PORTFOLIO for 1.15s, morph into ELANCHEZHIYAN over 1.35s
    const autoT = THREE.MathUtils.clamp((introElapsed.current - 1.15) / 1.35, 0, 1)
    const scrollT = THREE.MathUtils.clamp((progress.current - 0.005) / 0.06, 0, 1)
    const rawT = Math.max(autoT, scrollT)
    // Smooth cubic ease
    const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2
    // Mid-transition particle scatter burst (just like the video's smoke burst)
    const burst = Math.sin(t * Math.PI)

    const p = points.current.geometry.attributes.position
    const time = state.clock.elapsedTime
    for (let i = 0; i < from.length; i++) {
      const k = i * 3
      const drift = Math.sin(time * 0.9 + i * 0.03) * 0.014
      p.array[k] = THREE.MathUtils.lerp(from[i][0], to[i][0], t) + scatter[i][0] * burst * 0.65
      p.array[k + 1] = THREE.MathUtils.lerp(from[i][1], to[i][1], t) + scatter[i][1] * burst * 0.55 + drift
      p.array[k + 2] = THREE.MathUtils.lerp(from[i][2], to[i][2], t) + scatter[i][2] * burst * 0.75
    }
    p.needsUpdate = true

    // Gently fade particles out as user scrolls past the hero
    const mat = points.current.material
    mat.opacity = THREE.MathUtils.clamp(0.95 - progress.current * 4.5, 0.15, 0.95)
  })

  return (
    <points ref={points} geometry={geometry} position={[0, 0.72, 0]} scale={responsiveScale}>
      <pointsMaterial
        color="#efe2c4"
        size={0.042}
        transparent
        opacity={0.95}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

function OrbitalSystem() {
  const group = useRef()
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12
  })
  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[0.28, 32, 32]} />
        <meshBasicMaterial color="#e7c98e" />
      </mesh>
      {[1.25, 1.8, 2.3].map((r, i) => (
        <mesh key={r} rotation={[i * 0.8, i * 0.55, i * 0.3]}>
          <torusGeometry args={[r, 0.008, 8, 160]} />
          <meshBasicMaterial color="#b9965d" transparent opacity={0.65} />
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI * 2) / 24
        const r = 1.25 + (i % 3) * 0.52
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a * 1.4) * 0.65, Math.sin(a) * r]}>
            <sphereGeometry args={[i % 4 === 0 ? 0.055 : 0.025, 12, 12]} />
            <meshBasicMaterial color="#f1d7a3" />
          </mesh>
        )
      })}
    </group>
  )
}

function Portal({ z, scale = 1 }) {
  return (
    <group position={[0, 0, z]} scale={scale}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0, -i * 0.7]}>
          <boxGeometry args={[5.2 + i * 0.65, 3.5 + i * 0.5, 0.025]} />
          <meshBasicMaterial color="#b99a64" wireframe transparent opacity={0.55 - i * 0.08} />
        </mesh>
      ))}
    </group>
  )
}

export default function Universe({ progress, loaded }) {
  const group = useRef()
  const moon = useRef()

  useFrame((state) => {
    const p = progress.current
    const targetZ = 13 - p * 103
    const targetX = Math.sin(p * Math.PI * 2) * 1.7
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2, 1 / 60)
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, Math.sin(p * 8) * 0.45, 2, 1 / 60)
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetZ, 2, 1 / 60)
    state.camera.lookAt(targetX * 0.2, 0, targetZ - 8)
    if (moon.current) moon.current.rotation.y += 0.0008
    if (group.current) group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.08) * 0.02
  })

  const mobile = typeof window !== 'undefined' && window.innerWidth < 700

  return (
    <group ref={group}>
      <color attach="background" args={['#080807']} />
      <fog attach="fog" args={['#080807', 12, 82]} />
      <ambientLight intensity={0.45} />
      <pointLight position={[0, 5, 4]} color="#d9b879" intensity={25} distance={30} />
      <spotLight position={[-8, 9, -18]} angle={0.45} penumbra={0.8} intensity={30} color="#c6a36c" />
      <Stars radius={100} depth={70} count={mobile ? 900 : 2600} factor={3} saturation={0} fade speed={0.25} />
      <Sparkles count={mobile ? 90 : 280} scale={[24, 12, 100]} size={2} speed={0.18} color="#d9bd88" opacity={0.55} />
      <ParticleWord progress={progress} loaded={loaded} />
      <group position={[0, 0, -17]}>
        <OrbitalSystem />
      </group>
      <Portal z={-39} />
      <Portal z={-57} scale={0.8} />
      <group position={[0, -1.2, -78]} ref={moon}>
        <mesh>
          <sphereGeometry args={[4.1, 64, 64]} />
          <meshStandardMaterial color="#b9a17c" emissive="#6e5738" emissiveIntensity={0.35} roughness={0.9} />
        </mesh>
        <pointLight position={[0, 0, 4]} intensity={18} color="#d6b779" distance={20} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, -35]}>
        <planeGeometry args={[100, 120]} />
        <meshStandardMaterial color="#17130e" roughness={1} metalness={0.1} />
      </mesh>
    </group>
  )
}
