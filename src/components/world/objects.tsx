"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawShadow, makeTexture, type Draw } from "./textures";

type Vec = [number, number, number];

/** A box with softened edges. Sharp corners are what make 3D look fake. */
export function Box({
  size,
  radius = 0.03,
  color,
  metal = 0,
  rough = 0.5,
  position,
  rotation,
}: {
  size: Vec;
  radius?: number;
  color: string;
  metal?: number;
  rough?: number;
  position?: Vec;
  rotation?: Vec;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), [w, h, d, radius]);
  return (
    <mesh geometry={geometry} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} metalness={metal} roughness={rough} />
    </mesh>
  );
}

const ALUMINIUM = { color: "#b9bdc6", metal: 0.9, rough: 0.36 };
const BLACK = { color: "#17181c", metal: 0.3, rough: 0.45 };

export function Shadow({ position, size }: { position: Vec; size: [number, number] }) {
  const { texture } = useMemo(() => makeTexture(128, 128, drawShadow), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[size[0], size[1], 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** Only one screen repaints in any frame, so a repaint never piles up into a stutter. */
let paintedAt = -1;

/** A lit display. `live` screens redraw while they are on camera and the camera rests. */
export function Display({
  draw,
  width,
  height,
  pixels = [800, 500],
  live = false,
  position,
}: {
  draw: Draw;
  width: number;
  height: number;
  pixels?: [number, number];
  live?: boolean;
  position?: Vec;
}) {
  const [pw, ph] = pixels;
  const screen = useMemo(() => makeTexture(pw, ph, draw), [draw, pw, ph]);
  const mesh = useRef<THREE.Mesh>(null);
  const last = useRef(0);
  const where = useRef(new THREE.Vector3());
  useFrame(({ clock, camera }) => {
    if (!live || !mesh.current || sceneState.moving || paintedAt === clock.elapsedTime || clock.elapsedTime - last.current < 0.066) return;
    // Screens at neighbouring stops are off camera: leave them be.
    if (Math.abs(mesh.current.getWorldPosition(where.current).x - camera.position.x) > 11) return;
    last.current = paintedAt = clock.elapsedTime;
    draw(screen.ctx, clock.elapsedTime);
    const map = (mesh.current!.material as THREE.MeshBasicMaterial).map!;
    map.needsUpdate = true;
  });
  return (
    <mesh ref={mesh} position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={screen.texture} toneMapped={false} />
    </mesh>
  );
}

function Keys({ columns = 14, rows = 5, pitch = 0.17 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new RoundedBoxGeometry(pitch * 0.84, 0.035, pitch * 0.84, 2, 0.012), [pitch]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < columns * rows; i++) {
      m.setPosition((i % columns - (columns - 1) / 2) * pitch, 0, (Math.floor(i / columns) - (rows - 1) / 2) * pitch);
      ref.current?.setMatrixAt(i, m);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [columns, rows, pitch]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, columns * rows]}>
      <meshStandardMaterial color="#202127" roughness={0.55} />
    </instancedMesh>
  );
}

export function Laptop({ draw, live = true, position, rotation }: { draw: Draw; live?: boolean; position?: Vec; rotation?: Vec }) {
  return (
    <group position={position} rotation={rotation}>
      <Shadow position={[0, 0.003, 0]} size={[4, 3]} />
      <Box size={[2.8, 0.11, 1.9]} radius={0.05} position={[0, 0.065, 0]} {...ALUMINIUM} />
      <group position={[0, 0.128, -0.22]}>
        <Keys />
      </group>
      <Box size={[0.95, 0.008, 0.5]} position={[0, 0.123, 0.62]} color="#a7abb5" metal={0.8} rough={0.3} />
      <group position={[0, 0.13, -0.93]} rotation={[-0.26, 0, 0]}>
        <Box size={[2.8, 1.82, 0.06]} position={[0, 0.91, -0.03]} {...ALUMINIUM} />
        <Box size={[2.74, 1.76, 0.012]} position={[0, 0.91, 0.004]} color="#08090c" rough={0.2} />
        <Display draw={draw} live={live} width={2.62} height={1.64} position={[0, 0.91, 0.013]} />
      </group>
    </group>
  );
}

export function Monitor({ draw, live = false, position, rotation }: { draw: Draw; live?: boolean; position?: Vec; rotation?: Vec }) {
  return (
    <group position={position} rotation={rotation}>
      <Shadow position={[0, 0.002, -0.1]} size={[2, 1.3]} />
      <Box size={[1.1, 0.05, 0.65]} position={[0, 0.027, -0.1]} {...ALUMINIUM} />
      <Box size={[0.2, 0.9, 0.07]} position={[0, 0.47, -0.24]} {...ALUMINIUM} />
      <group position={[0, 1.5, -0.14]}>
        <Box size={[3.1, 2, 0.1]} radius={0.04} {...BLACK} />
        <Display draw={draw} live={live} width={2.98} height={1.86} position={[0, 0.01, 0.052]} />
      </group>
    </group>
  );
}

export function Phone({ draw, position, rotation }: { draw: Draw; position?: Vec; rotation?: Vec }) {
  return (
    <group position={position} rotation={rotation}>
      <Shadow position={[0, 0.002, 0]} size={[1.2, 0.8]} />
      <group position={[0, 0.82, 0]} rotation={[-0.14, 0, 0]}>
        <Box size={[0.8, 1.64, 0.08]} radius={0.1} color="#2a2c33" metal={0.8} rough={0.28} />
        <Display draw={draw} width={0.72} height={1.52} pixels={[360, 760]} position={[0, 0, 0.042]} />
      </group>
    </group>
  );
}

export function Keyboard({ position }: { position: Vec }) {
  return (
    <group position={position}>
      <Shadow position={[0, 0.002, 0]} size={[2.8, 1.2]} />
      <Box size={[2.15, 0.08, 0.78]} position={[0, 0.045, 0]} {...ALUMINIUM} />
      <group position={[0, 0.1, 0]}>
        <Keys columns={12} rows={4} />
      </group>
      <Box size={[0.34, 0.14, 0.52]} radius={0.07} position={[1.45, 0.07, 0.05]} {...ALUMINIUM} />
    </group>
  );
}

export function Mug({ position }: { position: Vec }) {
  const cup = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          [0, 0.02],
          [0.2, 0.02],
          [0.23, 0.06],
          [0.23, 0.52],
          [0.21, 0.52],
          [0.2, 0.08],
          [0, 0.08],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        40,
      ),
    [],
  );
  return (
    <group position={position}>
      <Shadow position={[0, 0.003, 0]} size={[0.9, 0.9]} />
      <mesh geometry={cup}>
        <meshStandardMaterial color="#e9e6df" roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.205, 32]} />
        <meshStandardMaterial color="#2d1a0f" roughness={0.15} />
      </mesh>
      <mesh position={[0.24, 0.28, 0]}>
        <torusGeometry args={[0.13, 0.035, 12, 32]} />
        <meshStandardMaterial color="#e9e6df" roughness={0.25} />
      </mesh>
    </group>
  );
}

export function Lamp({ position }: { position: Vec }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.34, 0.36, 0.07, 40]} />
        <meshStandardMaterial {...{ color: "#202227", metalness: 0.7, roughness: 0.35 }} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.55, 16]} />
        <meshStandardMaterial color="#202227" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0.28, 1.55, 0]} rotation={[0, 0, 0.55]}>
        <cylinderGeometry args={[0.16, 0.34, 0.42, 40, 1, true]} />
        <meshStandardMaterial color="#202227" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.33, 1.47, 0]}>
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshBasicMaterial color="#ffe3b5" toneMapped={false} />
      </mesh>
      {/* No real light here: desks appearing would change the light count and
          make three rebuild its shaders mid-flight, which stutters. */}
    </group>
  );
}

/** A matte black desk with a strip of light along its front edge. */
export function Desk({ width = 7, depth = 3.2, accent = "#6ea8ff" }) {
  return (
    <group>
      <Box size={[width, 0.14, depth]} position={[0, -0.071, 0]} color="#24262f" metal={0.35} rough={0.32} />
      <mesh position={[0, -0.09, depth / 2 + 0.004]}>
        <boxGeometry args={[width - 0.3, 0.025, 0.01]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {[-1, 1].map((x) => (
        <group key={x} position={[x * (width / 2 - 0.4), 0, 0]}>
          <Box size={[0.12, 2.5, 0.12]} position={[0, -1.39, 0]} {...BLACK} />
          <Box size={[0.2, 0.1, depth * 0.8]} position={[0, -2.64, 0]} {...BLACK} />
        </group>
      ))}
      <Shadow position={[0, -2.685, 0]} size={[width * 1.35, depth * 2]} />
    </group>
  );
}
