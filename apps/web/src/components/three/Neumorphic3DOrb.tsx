import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

interface OrbMeshProps {
  pulseBoost: number;
  hovered: boolean;
}

function NeumorphicCoreMesh({ pulseBoost, hovered }: OrbMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const satelliteRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      const targetRx = hovered ? state.pointer.y * 0.45 : Math.sin(t * 0.6) * 0.12;
      const targetRy = hovered ? state.pointer.x * 0.55 : t * 0.35;
      groupRef.current.rotation.x +=
        (targetRx - groupRef.current.rotation.x) * Math.min(1, delta * 5);
      groupRef.current.rotation.y +=
        (targetRy + pulseBoost * 1.4 - groupRef.current.rotation.y) * Math.min(1, delta * 4);
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.65 + pulseBoost;
      outerRingRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.5) * 0.15;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.9;
      innerRingRef.current.rotation.y = Math.PI / 4;
    }
    if (satelliteRef.current) {
      satelliteRef.current.position.x = Math.cos(t * 1.2) * 1.45;
      satelliteRef.current.position.y = Math.sin(t * 1.2) * 0.65;
      satelliteRef.current.position.z = Math.sin(t * 1.2) * 0.9;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Matte Obsidian 3D Core */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.88, 48, 48]} />
        <meshStandardMaterial color="#0e141c" roughness={0.28} metalness={0.72} />
      </mesh>

      {/* Glowing Electric-Cyan Equatorial Dial Ring */}
      <mesh ref={outerRingRef}>
        <torusGeometry args={[1.25, 0.045, 20, 80]} />
        <meshStandardMaterial
          color="#29c7ff"
          emissive="#00b4ff"
          emissiveIntensity={hovered ? 2.4 : 1.5}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>

      {/* Inner Precision Cyan Ring */}
      <mesh ref={innerRingRef}>
        <torusGeometry args={[1.05, 0.024, 16, 64]} />
        <meshStandardMaterial
          color="#7ce4ff"
          emissive="#29c7ff"
          emissiveIntensity={1.3}
          roughness={0.25}
        />
      </mesh>

      {/* Orbiting Sculpted White Neumorphic Satellite */}
      <mesh ref={satelliteRef} castShadow>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshStandardMaterial color="#f5f7fa" roughness={0.2} metalness={0.15} />
      </mesh>
    </group>
  );
}

export interface Neumorphic3DOrbProps {
  size?: 'sm' | 'lg';
  lowBandwidthMode?: boolean;
  label?: string;
}

export function Neumorphic3DOrb({
  size = 'lg',
  lowBandwidthMode = false,
  label = 'Interactive 3D Focusly Core',
}: Neumorphic3DOrbProps) {
  const [webglReady, setWebglReady] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pulseBoost, setPulseBoost] = useState(0);

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  const containerDimensions = size === 'sm' ? 'h-10 w-10' : 'h-48 w-48 sm:h-56 sm:w-56';

  if (!webglReady || lowBandwidthMode) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => setPulseBoost((p) => p + 1)}
        className={`neumo-obsidian relative inline-flex shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 ${containerDimensions}`}
      >
        <span className="h-[72%] w-[72%] rounded-full border-2 border-[#29C7FF] shadow-[0_0_16px_rgba(41,199,255,0.65)]" />
        <span
          className="absolute h-[42%] w-0.5 rounded-full bg-[#29C7FF] shadow-[0_0_10px_#29C7FF]"
          style={{ transform: `rotate(${(pulseBoost * 45) % 360}deg)` }}
        />
      </button>
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => setPulseBoost((p) => p + 1.5)}
      className={`neumo-well relative shrink-0 cursor-pointer overflow-hidden rounded-full ${containerDimensions}`}
      title="Move cursor to tilt or click to spin 3D orb"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 3.6], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 5, 5]} intensity={1.6} color="#ffffff" />
        <pointLight position={[-3, -2, 3]} intensity={1.8} color="#29c7ff" />
        <NeumorphicCoreMesh pulseBoost={pulseBoost} hovered={hovered} />
      </Canvas>
    </div>
  );
}
