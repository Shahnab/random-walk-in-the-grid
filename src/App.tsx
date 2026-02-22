/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, N8AO } from '@react-three/postprocessing';
import { Suspense, useState, useCallback } from 'react';
import * as THREE from 'three';
import Scene from './Scene';
import FPSCounter from './components/FPSCounter';

export default function App() {
  const [key, setKey] = useState(0);
  const [progress, setProgress] = useState({ current: 1, total: 3721 });

  const handleProgress = useCallback((current: number, total: number) => {
    setProgress({ current, total });
  }, []);

  const percentage = ((progress.current / progress.total) * 100).toFixed(1);

  return (
    <div className="w-full h-screen bg-black relative">
      <Canvas shadows={{ type: THREE.PCFShadowMap }} camera={{ position: [0, 0, 60], fov: 45 }} gl={{ antialias: true }}>
        <color attach="background" args={['#050505']} />
        <Suspense fallback={null}>
          <Scene key={key} onProgress={handleProgress} />
        </Suspense>
        <OrbitControls makeDefault />
        <EffectComposer disableNormalPass={false}>
          <N8AO halfRes color="black" aoRadius={2} intensity={1} />
          <Bloom luminanceThreshold={0.1} luminanceSmoothing={0.9} height={300} intensity={2.5} />
        </EffectComposer>
      </Canvas>
      
      <div className="absolute top-4 left-4 text-white/50 font-mono text-sm pointer-events-none select-none flex flex-col gap-1">
        <h1 className="text-white font-bold text-lg tracking-tight">Random Walk in the Grid</h1>
        <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-white/90 font-medium">
          <span>{progress.current.toLocaleString()} / {progress.total.toLocaleString()} visited</span>
          <div className="w-24 h-[1px] bg-white/20 relative overflow-hidden">
            <div 
              className="absolute top-0 left-0 h-full bg-white transition-all duration-300 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <span>{percentage}%</span>
        </div>
      </div>

      <FPSCounter />

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/30 font-mono text-xs tracking-widest pointer-events-none select-none">
        &lt;Shahnab&gt;
      </div>

      <button 
        onClick={() => {
          setKey(k => k + 1);
          setProgress(p => ({ ...p, current: 1 }));
        }}
        className="absolute bottom-8 right-8 bg-transparent hover:bg-white/10 text-white/80 hover:text-white px-6 py-2 rounded-full backdrop-blur-xl transition-all duration-300 font-mono text-xs tracking-widest uppercase border border-white/10 shadow-[0_0_15px_rgba(0,0,0,0.2)] hover:shadow-[0_0_25px_rgba(255,255,255,0.1)]"
      >
        Reset
      </button>
    </div>
  );
}

