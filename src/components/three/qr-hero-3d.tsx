'use client'

/**
 * QRSafe signature WebGL scene (three.js via @react-three/fiber).
 *
 * A holographic QR identity slab floats in deep space, orbited by neon rings,
 * prism glass shards and a cloud of light particles, with an animated scan
 * beam sweeping across the tag. Pointer movement tilts the whole stage with
 * spring-damped inertia; mobile devices automatically get a lighter rig.
 *
 * Fully self-contained (no network assets) and static under reduced motion.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer, RoundedBox, Sparkles } from '@react-three/drei'
import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/* Procedural QR texture - deterministic, brand-styled                 */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeQrTexture(seed: number, dark: string, light: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const n = 25
  const cell = 20
  const pad = 2 * cell
  const size = n * cell + pad * 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = light
  ctx.fillRect(0, 0, size, size)
  const rnd = mulberry32(seed)
  ctx.fillStyle = dark

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const inFinder =
        (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8)
      if (inFinder) continue
      if (rnd() > 0.52) ctx.fillRect(pad + x * cell, pad + y * cell, cell - 2, cell - 2)
    }
  }

  // Three finder squares.
  const finder = (fx: number, fy: number) => {
    const px = pad + fx * cell
    const py = pad + fy * cell
    ctx.fillStyle = dark
    ctx.fillRect(px, py, 7 * cell, 7 * cell)
    ctx.fillStyle = light
    ctx.fillRect(px + cell, py + cell, 5 * cell, 5 * cell)
    ctx.fillStyle = dark
    ctx.fillRect(px + cell * 2, py + cell * 2, 3 * cell, 3 * cell)
  }
  finder(0, 0)
  finder(n - 7, 0)
  finder(0, n - 7)

  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 4
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ------------------------------------------------------------------ */
/* Scene pieces                                                        */
/* ------------------------------------------------------------------ */

function QrSlab({ reduce }: { reduce: boolean }) {
  const group = useRef<THREE.Group>(null)
  const beam = useRef<THREE.Mesh>(null)
  // Holographic etching: dim teal-on-dark so the decorative slab never reads
  // as a blown-out / corrupted real QR behind the paper tag.
  const qrTex = useMemo(() => makeQrTexture(20260214, '#07131f', '#2fb3a4'), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      // Idle holographic sway.
      group.current.rotation.x = Math.sin(t * 0.4) * 0.07
      group.current.rotation.y = Math.sin(t * 0.55) * 0.12
      group.current.rotation.z = Math.sin(t * 0.33) * 0.045
    }
    if (!reduce && beam.current) {
      // Scan beam sweeps top-to-bottom forever.
      const cycle = (t * 0.45) % 1
      beam.current.position.y = 1.35 - cycle * 2.7
      const mat = beam.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.75 * Math.sin(cycle * Math.PI)
    }
  })

  return (
    <group ref={group}>
      {/* Glowing under-frame (slightly larger, emissive) */}
      <RoundedBox args={[2.7, 2.7, 0.16]} radius={0.14} smoothness={6} position={[0, 0, -0.05]}>
        <meshStandardMaterial color="#0e2a3a" emissive="#14d9c2" emissiveIntensity={0.55} roughness={0.3} metalness={0.6} />
      </RoundedBox>

      {/* Dark glass slab body */}
      <RoundedBox args={[2.6, 2.6, 0.14]} radius={0.13} smoothness={6}>
        <meshPhysicalMaterial
          color="#0b1526"
          roughness={0.24}
          metalness={0.5}
          clearcoat={1}
          clearcoatRoughness={0.18}
          envMapIntensity={1.4}
        />
      </RoundedBox>

      {/* QR face */}
      {qrTex ? (
        <mesh position={[0, 0, 0.078]}>
          <planeGeometry args={[2.14, 2.14]} />
          <meshStandardMaterial
            map={qrTex}
            roughness={0.5}
            metalness={0.08}
            emissive={'#0f4a48'}
            emissiveIntensity={0.2}
            emissiveMap={qrTex}
          />
        </mesh>
      ) : null}

      {/* Corner status dots */}
      {[
        [-1.02, 1.02],
        [1.02, 1.02],
        [-1.02, -1.02],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.085]}>
          <circleGeometry args={[0.055, 24]} />
          <meshBasicMaterial color={i === 1 ? '#7c5cff' : '#14d9c2'} />
        </mesh>
      ))}

      {/* Holographic scan beam */}
      {!reduce ? (
        <mesh ref={beam} position={[0, 0, 0.1]}>
          <planeGeometry args={[2.14, 0.07]} />
          <meshBasicMaterial
            color="#2ee6cf"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ) : null}
    </group>
  )
}

function OrbitRings({ reduce }: { reduce: boolean }) {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  const c = useRef<THREE.Mesh>(null)

  useFrame((_, dt) => {
    if (reduce) return
    if (a.current) a.current.rotation.z += dt * 0.22
    if (b.current) b.current.rotation.z -= dt * 0.16
    if (c.current) c.current.rotation.z += dt * 0.1
  })

  return (
    <group>
      <mesh ref={a} rotation={[Math.PI / 2.15, 0.25, 0]}>
        <torusGeometry args={[2.55, 0.014, 12, 160]} />
        <meshBasicMaterial color="#14d9c2" transparent opacity={0.85} />
      </mesh>
      <mesh ref={b} rotation={[Math.PI / 1.78, -0.4, 0.5]}>
        <torusGeometry args={[2.95, 0.011, 12, 160]} />
        <meshBasicMaterial color="#7c5cff" transparent opacity={0.7} />
      </mesh>
      <mesh ref={c} rotation={[Math.PI / 2.4, 0.9, -0.3]}>
        <torusGeometry args={[3.35, 0.008, 12, 160]} />
        <meshBasicMaterial color="#45cbe8" transparent opacity={0.5} />
      </mesh>
    </group>
  )
}

function GlassShards({ reduce }: { reduce: boolean }) {
  const shards = useMemo(
    () =>
      [
        { pos: [-2.5, 1.25, -0.6], scale: 0.34, color: '#14d9c2' },
        { pos: [2.45, 1.05, -0.9], scale: 0.28, color: '#7c5cff' },
        { pos: [2.1, -1.35, 0.2], scale: 0.24, color: '#45cbe8' },
        { pos: [-2.15, -1.5, 0.5], scale: 0.2, color: '#ff7a59' },
        { pos: [0.2, 2.05, -1.4], scale: 0.22, color: '#14d9c2' },
      ] as const,
    [],
  )
  return (
    <group>
      {shards.map((s, i) => (
        <Float
          key={i}
          speed={reduce ? 0 : 1.6 + i * 0.25}
          rotationIntensity={reduce ? 0 : 1.4}
          floatIntensity={reduce ? 0 : 1.5}
        >
          <mesh position={[s.pos[0], s.pos[1], s.pos[2]]} scale={s.scale}>
            {i % 2 === 0 ? <octahedronGeometry args={[1, 0]} /> : <icosahedronGeometry args={[1, 0]} />}
            <meshPhysicalMaterial
              color={s.color}
              roughness={0.12}
              metalness={0.25}
              transmission={0.85}
              thickness={0.6}
              envMapIntensity={1.6}
              clearcoat={1}
            />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

function MiniQrCubes({ reduce }: { reduce: boolean }) {
  const tex = useMemo(() => makeQrTexture(777, '#07131f', '#8fe6d9'), [])
  const cubes = useMemo(
    () =>
      [
        { pos: [-3.1, 0.4, -1.8], s: 0.5 },
        { pos: [3.2, -0.6, -2.1], s: 0.6 },
        { pos: [-1.9, -2.2, -2.6], s: 0.42 },
        { pos: [1.7, 2.2, -2.4], s: 0.45 },
      ] as const,
    [],
  )
  return (
    <group>
      {cubes.map((c, i) => (
        <Float
          key={i}
          speed={reduce ? 0 : 1.1 + i * 0.2}
          rotationIntensity={reduce ? 0 : 1.8}
          floatIntensity={reduce ? 0 : 1.4}
        >
          <mesh position={[c.pos[0], c.pos[1], c.pos[2]]} scale={c.s} rotation={[0.4 * i, 0.6 * i, 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshPhysicalMaterial
              color="#0b1526"
              roughness={0.3}
              metalness={0.55}
              clearcoat={0.8}
              map={i % 2 === 0 && tex ? tex : undefined}
              emissive={'#123c4a'}
              emissiveIntensity={0.25}
            />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

/** Pointer-follow spring rig around the entire stage. */
function Rig({ children, reduce }: { children: React.ReactNode; reduce: boolean }) {
  const group = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    if (!group.current || reduce) return
    const px = state.pointer.x
    const py = state.pointer.y
    const targetY = px * 0.28
    const targetX = -py * 0.2
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetY, 3.2, dt)
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 3.2, dt)
  })
  return <group ref={group}>{children}</group>
}

function SceneContent({ lite, reduce }: { lite: boolean; reduce: boolean }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 6]} intensity={1.5} color="#eafcf7" />
      <pointLight position={[-5, -2, 3]} intensity={22} color="#14d9c2" distance={14} />
      <pointLight position={[5, 3, -2]} intensity={18} color="#7c5cff" distance={16} />
      <spotLight position={[0, 7, 5]} angle={0.5} penumbra={0.8} intensity={40} color="#45cbe8" />

      <Rig reduce={reduce}>
        <Float speed={reduce ? 0 : 1.4} rotationIntensity={reduce ? 0 : 0.35} floatIntensity={reduce ? 0 : 0.9}>
          <QrSlab reduce={reduce} />
        </Float>
        <OrbitRings reduce={reduce} />
        <GlassShards reduce={reduce} />
        <MiniQrCubes reduce={reduce} />
      </Rig>

      <Sparkles
        count={lite ? 60 : 150}
        scale={[10, 7, 7]}
        size={lite ? 1.6 : 2.4}
        speed={reduce ? 0 : 0.32}
        opacity={0.65}
        color="#8ff2e3"
      />

      {/* Offline environment: lightformers give the glass materials reflections. */}
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2.2} color="#9ff5e8" position={[0, 4, 5]} scale={[8, 3, 1]} />
        <Lightformer intensity={1.4} color="#7c5cff" position={[-5, 1, 3]} scale={[4, 6, 1]} />
        <Lightformer intensity={1.1} color="#45cbe8" position={[5, -2, 2]} scale={[5, 4, 1]} />
      </Environment>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Public component with graceful degradation                          */
/* ------------------------------------------------------------------ */

interface QrHero3DProps {
  /** Lower particle counts + DPR for phones. */
  lite?: boolean
  className?: string
}

export default function QrHero3D({ lite = false, className }: QrHero3DProps) {
  const [failed, setFailed] = useState(false)
  const hostRef = useRef<HTMLDivElement>(null)
  // Pause the render loop whenever the canvas is scrolled offscreen so two
  // mounted scenes never fight for GPU time.
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const host = hostRef.current
    if (!host || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => setVisible(entries[0]?.isIntersecting ?? true),
      { rootMargin: '80px' },
    )
    io.observe(host)
    return () => io.disconnect()
  }, [])

  const prefersReduce = useMemo(() => {
    if (typeof window === 'undefined') return false
    return (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('a11y-reduced-motion')
    )
  }, [])

  if (failed) {
    // WebGL unavailable - render a soft ambient glow instead.
    return (
      <div
        aria-hidden="true"
        className={className}
        style={{
          background:
            'radial-gradient(40rem 26rem at 50% 45%, rgba(20,217,194,0.16), transparent 65%)',
        }}
      />
    )
  }

  return (
    <div ref={hostRef} className={className} aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 7.2], fov: 42 }}
        dpr={lite ? [1, 1.25] : [1, 1.75]}
        frameloop={visible ? 'always' : 'never'}
        gl={{ antialias: !lite, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
        }}
        onError={() => setFailed(true)}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <SceneContent lite={lite} reduce={prefersReduce} />
        </Suspense>
      </Canvas>
    </div>
  )
}
