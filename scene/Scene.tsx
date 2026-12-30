'use client';
import { Canvas, advance, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { useEffect } from 'react';
import * as THREE from 'three';
import type { SiteContent } from '@/config/content';
import { useStory } from '@/store/useStory';
import { Director } from './Director';
import { frames } from './lib/clock';

/** Studio clair : une grande source douce, deux bandeaux, un léger bleu dans les ombres. */
function Studio({ res }: { res: number }) {
  return (
    <Environment resolution={res} frames={1}>
      <color attach="background" args={['#DCDEE8']} />
      <Lightformer intensity={3} position={[0, 6, 3]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 7, 1]} />
      <Lightformer intensity={2.2} position={[-6, 2, 4]} rotation={[0, Math.PI / 3, 0]} scale={[3, 7, 1]} />
      <Lightformer intensity={1.2} position={[7, 1, 2]} rotation={[0, -Math.PI / 2.4, 0]} scale={[1.2, 8, 1]} />
      <Lightformer intensity={0.5} color="#C6CCF2" position={[0, -5, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[12, 6, 1]} />
      <Lightformer intensity={1.1} position={[0, 1.5, 9]} scale={[7, 0.7, 1]} />
    </Environment>
  );
}
function Loop() {
  const setDpr = useThree((s) => s.setDpr), gl = useThree((s) => s.gl), mobile = useStory((s) => s.mobile);
  useEffect(() => {
    // Résolution ajustée à la vitesse mesurée, jamais au modèle d'appareil supposé.
    const max = Math.min(window.devicePixelRatio || 1, 1.75), min = Math.min(1, max); let dpr = mobile ? Math.min(max, 1.5) : max, acc = 0, n = 0, good = 0; setDpr(dpr);
    frames.gl = gl;
    frames.render = (ms, dt) => {
      advance(ms / 1000); acc += dt; n++;
      if (n >= 45) { const fps = n / acc; if (fps < 42 && dpr > min) { dpr = Math.max(min, dpr - 0.25); setDpr(dpr); good = 0; } else if (fps > 57 && dpr < max) { if (++good > 5) { dpr = Math.min(max, dpr + 0.25); setDpr(dpr); good = 0; } } else good = 0; acc = 0; n = 0; }
    };
    const el = gl.domElement, lost = (e: Event) => { e.preventDefault(); frames.render = null; useStory.getState().set({ webgl: false, sceneReady: false }); };
    el.addEventListener('webglcontextlost', lost);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => useStory.getState().set({ sceneReady: true })));
    return () => { frames.render = null; el.removeEventListener('webglcontextlost', lost); cancelAnimationFrame(id); };
  }, [setDpr, gl, mobile]);
  return null;
}
export default function Scene({ content }: { content: SiteContent }) {
  const mobile = useStory((s) => s.mobile);
  return (
    <Canvas frameloop="never" shadows={{ type: THREE.PCFShadowMap }} resize={{ scroll: false, debounce: { scroll: 0, resize: 120 } }} camera={{ fov: 28, position: [0, 0, 9], near: 0.1, far: 90 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
      onCreated={({ gl, scene }) => { gl.setClearColor(0x000000, 0); scene.background = null; }} style={{ position: 'absolute', inset: 0 }}>
      <Studio res={mobile ? 128 : 256} />
      <Director content={content} />
      <Loop />
    </Canvas>
  );
}
