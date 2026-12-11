import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getAtmosphereStore } from './atmosphere';
import { shouldSkipIntro } from './introGate';

/**
 * WebGL volumetric dust — the breathing, depth-rich particle field behind the
 * whole experience. Lazy-loaded (code-split) and only mounted on capable
 * devices; it reads the shared atmosphere store every frame, so its color,
 * density and drift speed morph as scenes change. Camera parallaxes with the
 * pointer to give the void real depth.
 */

const DESKTOP_COUNT = 1050;
const LOW_POWER_COUNT = 650;
const MOBILE_COUNT = 320;

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uWarp;
  attribute float aRandom;
  varying float vFade;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (uSpeed + uWarp * 0.35) * (0.5 + aRandom) + 5.0, 10.0) - 5.0;
    float swirl = uWarp * (0.35 + aRandom * 0.6);
    float s = sin(swirl);
    float c = cos(swirl);
    p.xy = mat2(c, -s, s, c) * p.xy;
    p.x += sin(uTime * 0.25 + aRandom * 6.2831) * (0.25 + uWarp * 0.22);
    p.z = mod(p.z + uWarp * 2.4 * (0.4 + aRandom) + 6.0, 8.0) - 6.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = ((18.0 + aRandom * 42.0) * (1.0 + uWarp * 0.75)) / -mv.z;
    vFade = clamp(1.0 - (-mv.z) / 13.0, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vFade;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * uOpacity * vFade);
  }
`;

function Dust({ count }) {
  const matRef = useRef(null);

  const { positions, randoms } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = Math.random() * 8 - 6;
      rnd[i] = Math.random();
    }
    return { positions: pos, randoms: rnd };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 0.05 },
      uWarp: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0.16, 0.59, 1.0) },
    }),
    []
  );

  useFrame((state, delta) => {
    const { current, pointer, warp } = getAtmosphereStore();
    const u = uniforms;
    u.uTime.value += delta;
    u.uSpeed.value = current.dustSpeed;
    u.uWarp.value = warp;
    u.uOpacity.value = Math.min(1, current.dust + warp * 0.25);
    u.uColor.value.setRGB(current.accent[0], current.accent[1], current.accent[2]);

    const cam = state.camera;
    cam.position.x += (pointer.x * 0.7 - cam.position.x) * 0.04;
    cam.position.y += (-pointer.y * 0.5 - cam.position.y) * 0.04;
    cam.lookAt(0, 0, 0);
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function DustCanvas() {
  const isCompact = useMemo(() => shouldSkipIntro(), []);
  const isLowPower = useMemo(
    () => typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4,
    []
  );
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const count = isCompact ? MOBILE_COUNT : isLowPower ? LOW_POWER_COUNT : DESKTOP_COUNT;

  return (
    <Canvas
      frameloop={tabHidden ? 'never' : 'always'}
      gl={{
        antialias: false,
        alpha: true,
        stencil: false,
        depth: false,
        powerPreference: isCompact ? 'default' : 'high-performance',
      }}
      camera={{ position: [0, 0, 6], fov: 60 }}
      dpr={isCompact ? 1 : [1, 1.25]}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Dust count={count} />
    </Canvas>
  );
}
