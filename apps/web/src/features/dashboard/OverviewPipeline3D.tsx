import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface PipelineNodeMeta {
  id: string;
  step: number;
  label: string;
  color: string;
}

interface OverviewPipeline3DProps {
  nodes: PipelineNodeMeta[];
  activeIndex: number;
  lowBandwidthMode?: boolean;
  onSelectNode?: (index: number) => void;
}

export function OverviewPipeline3D({
  nodes,
  activeIndex,
  lowBandwidthMode = false,
  onSelectNode,
}: OverviewPipeline3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const onSelectRef = useRef(onSelectNode);
  const [webglReady, setWebglReady] = useState(true);

  activeIndexRef.current = activeIndex;
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    const container = containerRef.current;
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
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 260;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 1.3, 8.2);
    camera.lookAt(0, 0, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-5, -2, 3);
    scene.add(ambient, keyLight, rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Subtle floating ambient starfield
    const starCount = 90;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.055,
      transparent: true,
      opacity: 0.65,
    });
    const stars = new THREE.Points(starGeo, starMat);
    group.add(stars);

    // Build curved 3D pipeline path
    const points = nodes.map((_, idx) => {
      const t = nodes.length > 1 ? idx / (nodes.length - 1) : 0.5;
      const x = (t - 0.5) * 6.4;
      const y = Math.sin(t * Math.PI * 2) * 0.72;
      const z = Math.cos(t * Math.PI * 1.5) * 0.65;
      return new THREE.Vector3(x, y, z);
    });

    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.065, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.65,
      transparent: true,
      opacity: 0.75,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    group.add(tubeMesh);

    // Stage nodes with outer glow halo
    const nodeGeo = new THREE.IcosahedronGeometry(0.28, 2);
    const haloGeo = new THREE.SphereGeometry(0.38, 16, 16);
    const ringGeo = new THREE.TorusGeometry(0.45, 0.03, 12, 36);
    const nodeMeshes: THREE.Mesh[] = [];
    const haloMeshes: THREE.Mesh[] = [];
    const ringMeshes: THREE.Mesh[] = [];

    nodes.forEach((node, idx) => {
      const point = points[idx];
      if (!point) return;

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(node.color),
        emissive: new THREE.Color(node.color),
        emissiveIntensity: 0.42,
        roughness: 0.15,
        metalness: 0.45,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.copy(point);
      mesh.userData = { index: idx };
      group.add(mesh);
      nodeMeshes.push(mesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(node.color),
        transparent: true,
        opacity: 0.22,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(point);
      group.add(halo);
      haloMeshes.push(halo);

      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(node.color),
        transparent: true,
        opacity: 0.45,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(point);
      group.add(ring);
      ringMeshes.push(ring);
    });

    // Lightweight flowing data packets along the pipeline
    const packetGeo = new THREE.SphereGeometry(0.085, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const packetCount = 5;
    const packets = Array.from({ length: packetCount }, (_, i) => {
      const m = new THREE.Mesh(packetGeo, packetMat);
      m.userData = { offset: i / packetCount };
      group.add(m);
      return m;
    });

    // Pointer tilt & node click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let targetRotX = 0.08;
    let targetRotY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer!.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetRotY = nx * 0.28;
      targetRotX = 0.08 - ny * 0.16;
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer!.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      const firstHit = hits[0];
      if (firstHit) {
        const idx = firstHit.object.userData.index as number;
        onSelectRef.current?.(idx);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      group.rotation.y += (targetRotY + Math.sin(elapsed * 0.35) * 0.08 - group.rotation.y) * 0.06;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.06;

      const active = activeIndexRef.current;
      nodeMeshes.forEach((mesh, idx) => {
        const isActive = idx === active;
        const targetScale = isActive ? 1.38 + Math.sin(elapsed * 3.5) * 0.06 : 0.92;
        mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = isActive ? 0.85 : 0.28;

        const halo = haloMeshes[idx];
        if (halo) {
          const haloScale = isActive ? 1.55 + Math.sin(elapsed * 3.5) * 0.12 : 0.95;
          halo.scale.lerp(new THREE.Vector3(haloScale, haloScale, haloScale), 0.12);
          (halo.material as THREE.MeshBasicMaterial).opacity = isActive ? 0.32 : 0.1;
        }

        const ring = ringMeshes[idx];
        if (ring) {
          ring.rotation.x = elapsed * (isActive ? 1.4 : 0.5);
          ring.rotation.y = elapsed * (isActive ? 1.1 : 0.35);
          const ringScale = isActive ? 1.45 : 0.9;
          ring.scale.lerp(new THREE.Vector3(ringScale, ringScale, ringScale), 0.12);
          (ring.material as THREE.MeshBasicMaterial).opacity = isActive ? 0.85 : 0.22;
        }
      });

      packets.forEach((pkt) => {
        const u = ((elapsed * 0.16 + (pkt.userData.offset as number)) % 1 + 1) % 1;
        pkt.position.copy(curve.getPointAt(u));
      });

      renderer!.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('click', handleClick);
      starGeo.dispose();
      starMat.dispose();
      tubeGeo.dispose();
      tubeMat.dispose();
      nodeGeo.dispose();
      haloGeo.dispose();
      ringGeo.dispose();
      packetGeo.dispose();
      packetMat.dispose();
      nodeMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      haloMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      ringMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer?.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [nodes, lowBandwidthMode]);

  return (
    <div className="relative h-[240px] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 shadow-inner">
      <div
        ref={containerRef}
        className="h-full w-full cursor-pointer"
        aria-label="Interactive 3D Focusly learning workflow pipeline"
      />
      {!webglReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-slate-200">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {nodes.map((node, idx) => (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectNode?.(idx)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  idx === activeIndex
                    ? 'bg-white text-slate-900 shadow'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {node.step}. {node.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            {lowBandwidthMode
              ? 'Low-bandwidth mode active — showing lightweight pipeline view.'
              : 'Interactive 3D pipeline'}
          </p>
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-slate-300/90">
        <span>3D Interactive Pipeline • Click any node or step</span>
        <span>Stage {activeIndex + 1} / {nodes.length}</span>
      </div>
    </div>
  );
}

