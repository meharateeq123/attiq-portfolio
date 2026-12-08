"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Box, Display, Shadow } from "./objects";
import { drawGlow } from "./screens";
import { makeTexture, type Draw } from "./textures";

type Vec = [number, number, number];

export function Glow({ color, position, size }: { color: string; position: Vec; size: [number, number] }) {
  const { texture } = useMemo(() => makeTexture(128, 128, drawGlow(color)), [color]);
  return (
    <mesh position={position} scale={[size[0], size[1], 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
  );
}

/** A thin floating screen with a lit edge, bobbing gently. */
export function Panel({
  draw,
  accent,
  width,
  position,
  rotation,
  phase = 0,
  stand = false,
}: {
  draw: Draw;
  accent: string;
  width: number;
  position: Vec;
  rotation?: Vec;
  phase?: number;
  /** Mounted on a foot reaching the desk (height zero) instead of floating. */
  stand?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const height = width * 0.625;
  useFrame(({ clock }) => {
    if (ref.current && !stand) ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.8 + phase) * 0.06;
  });
  const drop = position[1] - height / 2;
  return (
    <group ref={ref} position={position} rotation={rotation}>
      <Glow color={accent} position={[0, 0, -0.25]} size={[width * 1.5, height * 1.7]} />
      <Box size={[width + 0.1, height + 0.1, 0.07]} radius={0.035} color="#2b3048" metal={0.85} rough={0.25} />
      <Display draw={draw} live width={width} height={height} position={[0, 0, 0.037]} />
      <mesh position={[0, -height / 2 - 0.06, 0.02]}>
        <boxGeometry args={[width * 0.6, 0.018, 0.018]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {stand && (
        <group position={[0, -position[1], -0.12]}>
          <Box size={[width * 0.3, 0.06, 0.8]} position={[0, 0.03, 0]} color="#2b3048" metal={0.85} rough={0.25} />
          <Box size={[0.22, drop + 0.5, 0.08]} position={[0, (drop + 0.5) / 2, 0]} color="#2b3048" metal={0.85} rough={0.25} />
        </group>
      )}
    </group>
  );
}

/** A paper plane circling off with the message. */
export function PaperPlane({ position }: { position: Vec }) {
  const ref = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const nose = [0.9, 0, 0];
    const left = [-0.7, 0.05, -0.6];
    const right = [-0.7, 0.05, 0.6];
    const spine = [-0.55, -0.06, 0];
    const keel = [-0.65, -0.36, 0];
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([nose, left, spine, nose, spine, right, nose, spine, keel].flat(), 3),
    );
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * 0.7;
    if (!ref.current) return;
    ref.current.position.set(position[0] + Math.cos(a) * 2.6, position[1] + Math.sin(a * 2) * 0.35, position[2] + Math.sin(a) * 1.2);
    ref.current.rotation.set(Math.cos(a) * 0.25, -a - Math.PI / 2, Math.cos(a * 2) * 0.2);
  });
  return (
    <group ref={ref}>
      <mesh geometry={geometry} scale={0.8}>
        <meshStandardMaterial color="#f4f6fb" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

