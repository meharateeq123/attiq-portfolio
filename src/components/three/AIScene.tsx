"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AICore } from "./AICore";
import { NodeNetwork } from "./NodeNetwork";
import { ParticleField } from "./ParticleField";
import { GridFloor } from "./GridFloor";
import { StudioEnvironment } from "./StudioEnv";
import { sceneState, TIER_BUDGET, type PerfTier } from "@/lib/scene-state";
import { coreNodes } from "@/config/site";

/**
 * One viewpoint per slide:
 * [coreX, coreY, coreScale, cameraX, cameraY, cameraZ, coreTurn]
 */
const POSES: readonly number[][] = [
  [4.6, -0.4, 0.8, 0, 0.4, 12, 0], // hero: core clear of the headline
  [-4.2, 0.3, 1.1, 2.5, 1.8, 10.5, 1.2], // about
  [4.4, 0, 1.0, -3.0, -1.2, 11.5, 2.5], // build
  [0, -1.2, 1.25, 0, 4.5, 11, 3.6], // agentic: looking down on it
  [-4.8, -0.2, 0.95, -2.0, 0.2, 13.5, 4.7], // work
  [5.2, 1.2, 0.85, 3.0, -1.6, 11.5, 5.9], // stack: from below
  [-3.6, -0.6, 1.05, 1.0, 3.0, 12.5, 7.0], // impact
  [4.8, -0.3, 0.85, 0, 0.8, 11.5, 8.2], // contact: beside the copy
];

/**
 * Composes the environment and drives the camera from scroll + pointer.
 *
 * The camera is never controlled by React state — it's lerped toward a target
 * pose every frame, which is what makes the movement feel weighted rather than
 * snapping between section boundaries.
 */
export function AIScene({ tier, reducedMotion }: { tier: PerfTier; reducedMotion: boolean }) {
  const root = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const budget = TIER_BUDGET[tier];

  // Narrow viewports centre the core behind the copy; wide ones push it right
  // so the headline owns the left half, as in the layout reference.
  const isNarrow = size.width < 1024;

  const target = useRef({ x: 0, y: 0.4, z: 12 });

  useFrame((_, delta) => {
    // Clamp delta so a backgrounded tab doesn't produce one enormous jump.
    const dt = Math.min(delta, 0.05);
    const damp = 1 - Math.pow(0.001, dt);

    // Smooth the raw pointer once, here, for every consumer in the scene.
    sceneState.smoothX += (sceneState.pointerX - sceneState.smoothX) * damp * 0.55;
    sceneState.smoothY += (sceneState.pointerY - sceneState.smoothY) * damp * 0.55;

    const s = sceneState.scroll;

    // --- pose for this slide ---------------------------------------------
    // Narrow screens have no stage, so their slide number comes from scroll.
    const at = isNarrow ? s * (POSES.length - 1) : sceneState.stage;
    const i = Math.min(POSES.length - 2, Math.max(0, Math.floor(at)));
    const t = THREE.MathUtils.smoothstep(at - i, 0, 1);
    const mix = (k: number) => THREE.MathUtils.lerp(POSES[i][k], POSES[i + 1][k], t);

    // --- scene placement -------------------------------------------------
    if (root.current) {
      const offsetX = isNarrow ? 0 : mix(0);
      // On narrow screens the core drops below the hero copy.
      const narrowDrop = isNarrow ? -1.5 * THREE.MathUtils.clamp(1 - at, 0, 1) : 0;
      const scale = mix(2) * (isNarrow ? 0.65 : 1);

      root.current.position.x += (offsetX - root.current.position.x) * damp * 0.6;
      root.current.position.y += (mix(1) + narrowDrop - root.current.position.y) * damp * 0.6;
      root.current.scale.setScalar(
        THREE.MathUtils.lerp(root.current.scale.x || scale, scale, damp * 0.6),
      );
      if (!reducedMotion) {
        root.current.rotation.y += (mix(6) - root.current.rotation.y) * damp * 0.6;
      }
    }

    // --- camera rig ------------------------------------------------------
    // Flies to a new viewpoint for each slide, with a light pointer parallax.
    target.current.x = mix(3) + sceneState.smoothX * 0.8;
    target.current.y = mix(4) - sceneState.smoothY * 0.6;
    target.current.z = mix(5);

    camera.position.x += (target.current.x - camera.position.x) * damp * 0.55;
    camera.position.y += (target.current.y - camera.position.y) * damp * 0.55;
    camera.position.z += (target.current.z - camera.position.z) * damp * 0.55;

    // Look at the world origin, NOT at the group. Aiming the camera at the
    // group would rotate it back into frame and cancel the offset above,
    // re-centring the core over the headline.
    camera.lookAt(0, (root.current?.position.y ?? 0) * 0.35, 0);
  });

  return (
    <>
      {/* The core is solid metal now, so it needs something to reflect and
          something to be lit by — without these it renders as a black
          silhouette. Directional lights only: they have no position falloff, so
          they keep working as the scroll rig sweeps the core across the frame. */}
      <StudioEnvironment />
      <ambientLight intensity={0.42} />
      <directionalLight position={[6, 7, 6]} intensity={2.5} color="#dbeaff" />
      <directionalLight position={[-7, -1.5, -4]} intensity={1.7} color="#2f7fd6" />
      <directionalLight position={[0, -4, 5]} intensity={0.8} color="#7ee8ff" />

      {/* The core assembly — swept around the frame by the scroll rig above. */}
      <group ref={root}>
        <AICore reducedMotion={reducedMotion} />
        {/* Labels are suppressed on narrow viewports: the core sits behind the
            copy there, and floating chips would land on top of the headline. */}
        <NodeNetwork
          count={budget.nodes}
          labelCount={isNarrow ? 0 : coreNodes.length}
          reducedMotion={reducedMotion}
        />
        <GridFloor reducedMotion={reducedMotion} />
      </group>

      {/* World-space environment, deliberately outside the swept group so it
          stays put while the core moves through it. The drifting wireframe
          shards that used to live here are gone: at hero scale they crossed the
          headline and read as clutter rather than as depth. A few stars do the
          same job without competing. */}
      <ParticleField count={budget.particles} reducedMotion={reducedMotion} />
    </>
  );
}
