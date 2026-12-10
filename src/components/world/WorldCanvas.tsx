"use client";

import { memo, useEffect, useLayoutEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { sceneState } from "@/lib/scene-state";
import { Station } from "./stations";
import { STEPS, stationAt } from "./steps";

const BACKGROUND = "#15161b";
const FOV = 38;
const SPREAD = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** Soft studio reflections, so metal and glass have something real to show. */
function Reflections() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

type View = {
  /** Wide screens: camera side offset, height, distance. */
  side: number;
  height: number;
  distance: number;
  /** The height it looks at, wide and tall. */
  look: number;
  tallLook: number;
  /** Half the width of the scene, which a tall screen has to fit. */
  half: number;
  /** Half the height of the scene, which the space above the caption card has to fit. */
  rise: number;
};

const view = (side: number, height: number, distance: number, look: number, tallLook: number, half: number, rise: number): View => ({ side, height, distance, look, tallLook, half, rise });

const VIEW: Record<(typeof STEPS)[number]["id"], View> = {
  hero: view(1.2, 3.3, 10.2, 1, 0.8, 2.7, 1.7),
  about: view(0.6, 3, 11.4, 1.5, 1.6, 3, 2.3),
  courses: view(-0.8, 2.9, 11.4, 1.5, 1.6, 3, 2.3),
  build: view(-0.4, 2.4, 14.4, 1.7, 1.7, 3.45, 2.9),
  agentic: view(0.8, 3.4, 11.8, 1.7, 2, 2.9, 2.6),
  work: view(0.6, 2.4, 13.4, 1.9, 2.1, 3.45, 2.8),
  "work-2": view(-1, 2.4, 13.4, 1.7, 1.7, 3.45, 2.5),
  stack: view(0, 1.6, 16.4, -0.4, 0.55, 4.1, 3.5),
  impact: view(-1.2, 2.8, 11.4, 1.5, 1.6, 3, 2.3),
  contact: view(0.8, 2.8, 11.6, 1.7, 1.8, 2.7, 2.4),
};

/** Room kept clear for the header on tall screens, in pixels. */
const HEADER = 66;

function Journey({ still }: { still: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const stations = useRef<(THREE.Group | null)[]>([]);
  const aim = useRef(new THREE.Vector3());
  const motion = useRef({ at: 0, arc: 0 });
  const smooth = useRef<number[]>([]);

  useLayoutEffect(() => {
    if (size.width >= size.height) camera.clearViewOffset();
  }, [camera, size]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const at = THREE.MathUtils.clamp(sceneState.stage, 0, STEPS.length - 1);
    const i = Math.min(STEPS.length - 2, Math.floor(at));
    const t = THREE.MathUtils.clamp(sceneState.stage - i, -0.2, 1.2);
    const aspect = size.width / size.height;
    const tall = aspect < 1;

    // Tall screens: the scene lives between the header and the top of the caption card.
    const H = size.height;
    const cards = sceneState.tops;
    const top = (k: number) => {
      const target = cards[k] ?? H * 0.5;
      const from = smooth.current[k] ?? target;
      return (smooth.current[k] = from + (target - from) * (1 - Math.exp(-dt * 10)));
    };

    const pose = (k: number) => {
      const [x] = stationAt(k);
      const v = VIEW[STEPS[k].id];
      if (tall) {
        const room = Math.max(120, top(k) - HEADER);
        const d = Math.max(v.distance, v.half / (SPREAD * aspect), (v.rise * H) / (room * SPREAD));
        return [x, v.height, d, x, v.tallLook, H / 2 - (HEADER + room / 2)];
      }
      // Wide screens look left of the desk so the caption has its own side.
      const d = v.distance * Math.max(1, 1.62 / aspect);
      return [x + v.side, v.height, d, x - d * 0.28, v.look];
    };
    const a = pose(i);
    const b = pose(i + 1);
    const mix = (n: number) => THREE.MathUtils.lerp(a[n], b[n], t);

    // The faster the travel, the further the camera draws back.
    const m = motion.current;
    const speed = Math.abs(sceneState.stage - m.at) / Math.max(dt, 0.001);
    m.at = sceneState.stage;
    m.arc += ((still ? 0 : Math.min(1, speed / 2.4)) - m.arc) * (1 - Math.exp(-dt * 7));

    const follow = 1 - Math.exp(-dt * 3);
    sceneState.smoothX += ((still ? 0 : sceneState.pointerX) - sceneState.smoothX) * follow;
    sceneState.smoothY += ((still ? 0 : sceneState.pointerY) - sceneState.smoothY) * follow;

    const z = mix(2) + m.arc * 3;
    camera.position.set(mix(0) + sceneState.smoothX * 0.45, mix(1) + m.arc * 0.8 - sceneState.smoothY * 0.25, z);
    aim.current.set(mix(3), mix(4), 0);
    camera.lookAt(aim.current);

    // Tall screens show the scene in the upper part, leaving the lower for words.
    if (tall) camera.setViewOffset(size.width, H, 0, mix(5), size.width, H);

    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = z + 3;
      fog.far = z + 19;
    }

    // Only the desks on camera are drawn.
    stations.current.forEach((s, k) => {
      if (s) s.visible = Math.abs(k - at) < (sceneState.moving ? 1.05 : 0.6);
    });
  });

  return (
    <>
      {STEPS.map((step, k) => (
        <group key={step.id} position={stationAt(k)} ref={(g) => void (stations.current[k] = g)}>
          <Station index={k} />
        </group>
      ))}
    </>
  );
}

/**
 * Sends every shader, texture and shape to the graphics card while the loader is
 * still up, so nothing has to be prepared in the middle of a camera move.
 */
function Warm({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    const warm = async () => {
      await document.fonts?.ready;
      await gl.compileAsync(scene, camera).catch(() => {});
      if (cancelled) return;
      const hidden: THREE.Object3D[] = [];
      const culled: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      });
      gl.render(scene, camera);
      hidden.forEach((o) => (o.visible = false));
      culled.forEach((o) => (o.frustumCulled = true));
      onReady();
    };
    const id = window.setTimeout(warm, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

/** Drops to a lighter resolution, once, on a machine that cannot hold the frame rate. */
function Governor() {
  const setDpr = useThree((s) => s.setDpr);
  const sample = useRef({ frames: 0, time: 0, done: false });
  useFrame(({ clock }, delta) => {
    const s = sample.current;
    // Skip start-up, travel and background tabs.
    if (s.done || clock.elapsedTime < 3 || sceneState.moving || delta > 0.2) return;
    s.frames++;
    s.time += delta;
    if (s.frames < 90) return;
    if (s.time / s.frames > 0.022) {
      setDpr(1);
      s.done = true;
    }
    s.frames = s.time = 0;
  });
  return null;
}

function WorldCanvas({ still, onReady }: { still: boolean; onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: FOV, near: 0.1, far: 90, position: [0, 3.6, 10] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 14, 30]} />
      <Reflections />
      <hemisphereLight args={["#cfd8ea", "#1a1410", 0.55]} />
      <directionalLight position={[5, 8, 6]} intensity={1.9} color="#fff2e0" />
      <directionalLight position={[-7, 4, -3]} intensity={0.9} color="#7fa6e8" />
      <mesh position={[0, -2.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[500, 90]} />
        <meshStandardMaterial color="#1d1e24" roughness={0.75} />
      </mesh>
      <Journey still={still} />
      <Warm onReady={onReady} />
      <Governor />
    </Canvas>
  );
}

// Memoised: a caption change must not re-render the 3D scene mid-flight.
export default memo(WorldCanvas);
