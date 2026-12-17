import type { VisualSceneEdge, VisualSceneInstruction, VisualSceneNode } from '@focusly/shared';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Badge, Button } from '../ui/index.js';

function detectWebGL(): boolean {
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

type CameraPreset = 'front' | 'iso' | 'top';

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0.2, 6.2],
  iso: [3.4, 2.2, 5.2],
  top: [0, 5.8, 0.8],
};

function AnimatedEdgePacket({
  fromPos,
  toPos,
  playing,
  replayNonce,
}: {
  fromPos: [number, number, number];
  toPos: [number, number, number];
  playing: boolean;
  replayNonce: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
  }, [replayNonce]);

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    if (playing) {
      progressRef.current = (progressRef.current + delta * 0.55) % 1;
    }
    const t = progressRef.current;
    meshRef.current.position.set(
      THREE.MathUtils.lerp(fromPos[0], toPos[0], t),
      THREE.MathUtils.lerp(fromPos[1], toPos[1], t),
      THREE.MathUtils.lerp(fromPos[2], toPos[2], t),
    );
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.12, 16, 16]} />
      <meshStandardMaterial color="#f4a972" emissive="#dc8461" emissiveIntensity={0.8} />
    </mesh>
  );
}

function SceneNodeMesh({
  node,
  highlighted,
  selected,
  playing,
  onSelect,
}: {
  node: VisualSceneNode;
  highlighted: boolean;
  selected: boolean;
  playing: boolean;
  onSelect: (node: VisualSceneNode) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current || !playing) return;
    const t = state.clock.getElapsedTime();
    meshRef.current.rotation.y = Math.sin(t * 0.8 + node.position[0]) * 0.25;
    if (highlighted) {
      const s = 1.08 + Math.sin(t * 3) * 0.05;
      meshRef.current.scale.set(s, s, s);
    } else {
      meshRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={node.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
    >
      {node.kind === 'instance' || node.kind === 'child' ? (
        <sphereGeometry args={[0.52, 28, 28]} />
      ) : node.kind === 'interface' ? (
        <torusGeometry args={[0.48, 0.16, 18, 40]} />
      ) : node.kind === 'device' ? (
        <cylinderGeometry args={[0.45, 0.45, 0.7, 24]} />
      ) : (
        <boxGeometry args={[1.05, 0.72, 0.55]} />
      )}
      <meshStandardMaterial
        color={selected ? '#2c7a5b' : node.color}
        emissive={highlighted ? '#f4a972' : '#000000'}
        emissiveIntensity={highlighted ? 0.35 : 0}
        roughness={0.35}
        metalness={0.15}
      />
    </mesh>
  );
}

function InteractiveSceneGroup({
  scene,
  highlightedIds,
  selectedNodeId,
  playing,
  replayNonce,
  cameraPreset,
  onSelectNode,
}: {
  scene: VisualSceneInstruction;
  highlightedIds: Set<string>;
  selectedNodeId: string | null;
  playing: boolean;
  replayNonce: number;
  cameraPreset: CameraPreset;
  onSelectNode: (node: VisualSceneNode) => void;
}) {
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));

  useFrame((state, delta) => {
    const target = CAMERA_POSITIONS[cameraPreset];
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      target[0],
      Math.min(1, delta * 3.5),
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      target[1],
      Math.min(1, delta * 3.5),
    );
    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      target[2],
      Math.min(1, delta * 3.5),
    );
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <group>
      {scene.nodes.map((node) => (
        <SceneNodeMesh
          key={node.id}
          node={node}
          highlighted={highlightedIds.has(node.id)}
          selected={selectedNodeId === node.id}
          playing={playing}
          onSelect={onSelectNode}
        />
      ))}
      {scene.edges.map((edge: VisualSceneEdge, idx: number) => {
        const from = nodeMap.get(edge.from);
        const to = nodeMap.get(edge.to);
        if (!from || !to || !edge.animatedPacket) return null;
        return (
          <AnimatedEdgePacket
            key={`${edge.from}-${edge.to}-${idx}`}
            fromPos={from.position}
            toPos={to.position}
            playing={playing}
            replayNonce={replayNonce}
          />
        );
      })}
    </group>
  );
}

export interface Educational3DVisualizerProps {
  scene: VisualSceneInstruction;
  lowBandwidthMode?: boolean;
}

export function Educational3DVisualizer({
  scene,
  lowBandwidthMode = false,
}: Educational3DVisualizerProps) {
  const [webglSupported, setWebglSupported] = useState(false);
  const [force2DFallback, setForce2DFallback] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [replayNonce, setReplayNonce] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [stageIndex, setStageIndex] = useState(0);
  const [selectedNode, setSelectedNode] = useState<VisualSceneNode | null>(scene.nodes[0] ?? null);

  useEffect(() => {
    setWebglSupported(detectWebGL());
  }, []);

  useEffect(() => {
    setStageIndex(0);
    setSelectedNode(scene.nodes[0] ?? null);
  }, [scene]);

  const activeStage = scene.stages[stageIndex] ?? scene.stages[0];
  const highlightedIds = new Set(activeStage?.highlightIds ?? []);
  const show3D = webglSupported && !lowBandwidthMode && !force2DFallback;

  return (
    <div className="space-y-3 rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#3B2214]">{scene.title}</p>
          <p className="text-xs text-[#7A5843]">{scene.summary}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="brand">{show3D ? '3D Three.js View' : '2D Diagram Fallback'}</Badge>
          <Button size="sm" variant="outline" onClick={() => setForce2DFallback((prev) => !prev)}>
            {show3D ? 'Switch to 2D' : 'Try 3D View'}
          </Button>
        </div>
      </div>

      {/* Animation & Camera Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setStageIndex(0);
              setPlaying(true);
              setReplayNonce((n) => n + 1);
            }}
          >
            Replay
          </Button>
        </div>
        {show3D && (
          <div className="flex flex-wrap gap-1.5">
            {(['front', 'iso', 'top'] as const).map((preset) => (
              <Button
                key={preset}
                size="sm"
                variant={cameraPreset === preset ? 'secondary' : 'outline'}
                onClick={() => setCameraPreset(preset)}
              >
                Camera: {preset}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* 3D Canvas or Graceful 2D Interactive Fallback */}
      {show3D ? (
        <div className="h-64 w-full overflow-hidden rounded-2xl border border-[#D5C3A8] bg-[#F4EAD5]">
          <Canvas camera={{ position: CAMERA_POSITIONS.iso, fov: 45 }}>
            <ambientLight intensity={0.9} />
            <directionalLight position={[4, 6, 5]} intensity={1.3} />
            <InteractiveSceneGroup
              scene={scene}
              highlightedIds={highlightedIds}
              selectedNodeId={selectedNode?.id ?? null}
              playing={playing}
              replayNonce={replayNonce}
              cameraPreset={cameraPreset}
              onSelectNode={setSelectedNode}
            />
          </Canvas>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D5C3A8] bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {scene.nodes.map((node) => {
              const isHighlighted = highlightedIds.has(node.id);
              const isSelected = selectedNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`rounded-2xl border p-3 text-left text-xs transition-all ${
                    isHighlighted
                      ? 'border-[#DC8461] bg-[#FAF4E6] shadow-sm'
                      : 'border-[#E2D2B7] bg-white'
                  } ${isSelected ? 'ring-2 ring-[#DC8461]' : ''}`}
                >
                  <p className="font-bold text-[#3B2214]">{node.label}</p>
                  {node.sublabel && <p className="text-[#7A5843]">{node.sublabel}</p>}
                </button>
              );
            })}
          </div>
          {scene.edges.length > 0 && (
            <p className="mt-3 text-xs text-[#7A5843]">
              <strong>Connections:</strong>{' '}
              {scene.edges.map((e) => `${e.from} --(${e.label ?? 'rel'})--> ${e.to}`).join(' | ')}
            </p>
          )}
        </div>
      )}

      {/* Synchronised Explanation Stages */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {scene.stages.map((st) => (
            <Button
              key={st.stageIndex}
              size="sm"
              variant={stageIndex === st.stageIndex ? 'secondary' : 'outline'}
              onClick={() => setStageIndex(st.stageIndex)}
            >
              {st.label}
            </Button>
          ))}
        </div>
        {activeStage && (
          <p className="rounded-2xl border border-[#E2D2B7] bg-white p-3 text-xs text-[#3B2214]">
            <strong>{activeStage.label}:</strong> {activeStage.narration}
          </p>
        )}
      </div>

      {/* Interactive Node Inspector */}
      {selectedNode && (
        <div className="rounded-2xl border border-[#E2D2B7] bg-white p-3 text-xs text-[#5C3A27]">
          <p className="font-bold text-[#3B2214]">
            Selected Object: {selectedNode.label} ({selectedNode.kind})
          </p>
          {selectedNode.properties.length > 0 && (
            <p className="mt-1">
              <strong>Properties:</strong> {selectedNode.properties.join(', ')}
            </p>
          )}
          {selectedNode.methods.length > 0 && (
            <p className="mt-0.5">
              <strong>Methods:</strong> {selectedNode.methods.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
