import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface FocuslyLogo3DProps {
  lowBandwidthMode?: boolean;
}

export function FocuslyLogo3D({ lowBandwidthMode = false }: FocuslyLogo3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || lowBandwidthMode) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglReady(false);
      return;
    }

    setWebglReady(true);
    const size = 38;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0.15, 3.6);
    camera.lookAt(0, 0, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(3, 4, 4);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-3, -2, 2);
    scene.add(ambient, keyLight, rimLight);

    const logoGroup = new THREE.Group();
    scene.add(logoGroup);

    // 3D "F" letter built from 3 crisp extruded bars
    const letterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.35,
    });

    const stemGeo = new THREE.BoxGeometry(0.32, 1.35, 0.32);
    const topBarGeo = new THREE.BoxGeometry(0.86, 0.3, 0.32);
    const midBarGeo = new THREE.BoxGeometry(0.64, 0.26, 0.32);

    const stem = new THREE.Mesh(stemGeo, letterMat);
    stem.position.set(-0.24, 0, 0);

    const topBar = new THREE.Mesh(topBarGeo, letterMat);
    topBar.position.set(0.05, 0.52, 0);

    const midBar = new THREE.Mesh(midBarGeo, letterMat);
    midBar.position.set(-0.04, 0.04, 0);

    logoGroup.add(stem, topBar, midBar);

    // Orbiting 3D accent ring
    const ringGeo = new THREE.TorusGeometry(0.95, 0.055, 12, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xa855f7,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.5,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = 0.65;
    logoGroup.add(ring);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      logoGroup.rotation.y = Math.sin(t * 1.15) * 0.45;
      logoGroup.rotation.x = Math.cos(t * 0.9) * 0.12;
      ring.rotation.z = t * 1.1;
      renderer!.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      stemGeo.dispose();
      topBarGeo.dispose();
      midBarGeo.dispose();
      letterMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [lowBandwidthMode]);

  return (
    <span className="relative inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-fuchsia-600 shadow-[0_8px_18px_rgba(79,70,229,0.45),inset_0_1.5px_2px_rgba(255,255,255,0.55)]">
      <span ref={mountRef} className="inline-flex h-full w-full items-center justify-center" aria-hidden="true" />
      {!webglReady && (
        <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]">
          F
        </span>
      )}
    </span>
  );
}

