import { OrbitControls, MeshReflectorMaterial } from '@react-three/drei';
import GridLines from './components/GridLines';
import Walker from './components/Walker';
import { Vector3 } from 'three';

export default function Scene({ onProgress }: { onProgress?: (current: number, total: number) => void }) {
  return (
    <>
      <fog attach="fog" args={['#050505', 30, 90]} />
      
      <GridLines size={60} spacing={1} />
      <Walker onProgress={onProgress} />
      
      {/* Glossy Background Plate with Reflections */}
      <mesh position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[150, 150]} />
        <MeshReflectorMaterial
          blur={[400, 100]} // Blur ground reflections (width, height), 0 skips blur
          resolution={1024} // Off-buffer resolution, lower=faster, higher=better quality, slower
          mixBlur={1} // How much blur mixes with surface roughness (default = 1)
          mixStrength={1.5} // Strength of the reflection
          roughness={0.6} // Surface roughness
          depthScale={1} // Scale the depth factor (0 = no depth, default = 0)
          minDepthThreshold={0.4} // Lower edge for the depthTexture interpolation (default = 0)
          maxDepthThreshold={1.4} // Upper edge for the depthTexture interpolation (default = 0)
          color="#151515" // Base color
          metalness={0.8} // Metalness
          mirror={0.5} // Mirror intensity
        />
      </mesh>

      {/* Main Spotlight (Invisible Source) */}
      <spotLight
        position={[15, 15, 30]}
        angle={0.4}
        penumbra={1}
        intensity={80}
        distance={100}
        castShadow
        shadow-mapSize={[2048, 2048]}
        color="#ffffff"
      />
      
      {/* Fill Light */}
      <ambientLight intensity={0.1} />
      <pointLight position={[-20, -20, 20]} intensity={5} color="#4444ff" distance={50} />
    </>
  );
}
