"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { stack } from "@/config/site";
import { Box, Shadow } from "./objects";
import { CYCLE } from "./screens";
import { makeTexture } from "./textures";

type Vec = [number, number, number];

const Cylinder = ({
  args,
  color,
  metal = 0,
  rough = 0.5,
  position,
  rotation,
}: {
  args: [number, number, number];
  color: string;
  metal?: number;
  rough?: number;
  position?: Vec;
  rotation?: Vec;
}) => (
  <mesh position={position} rotation={rotation}>
    <cylinderGeometry args={[...args, 32]} />
    <meshStandardMaterial color={color} metalness={metal} roughness={rough} />
  </mesh>
);

/* ---------------------------------------------------------------------------
 * The sorting cell: a cube rides in on a belt, the arm picks it up and puts it
 * in the tray of the same colour. One cube per CYCLE seconds.
 * ------------------------------------------------------------------------- */
const COLORS = ["#4f8df0", "#e5586a", "#3ecf8e"];
const ARM: Vec = [-0.2, 0, -0.35];
const PICK: Vec = [-1.75, 0.4, 0.55];
const TRAYS: Vec[] = [
  [0.55, 0.24, 0.8],
  [1.45, 0.24, 0.45],
  [2.1, 0.24, -0.2],
];
const CUBE = 0.34;
/** Length of the two arm sections, shoulder height, wrist-to-grip distance. */
const [L1, L2, SHOULDER, GRIP] = [1.5, 1.3, 0.77, 0.46];

const up = (p: Vec, y = 1.15): Vec => [p[0], y, p[2]];
const smooth = (v: number) => THREE.MathUtils.smootherstep(v, 0, 1);

/** Where the gripper is, as a share `t` of one cycle, when serving `tray`. */
function path(t: number, tray: Vec): Vec {
  const home = up(PICK, 1.25);
  const keys: [number, Vec][] = [
    [0, home],
    [0.16, home],
    [0.28, PICK],
    [0.34, PICK],
    [0.46, up(PICK)],
    [0.64, up(tray)],
    [0.74, tray],
    [0.8, tray],
    [0.88, up(tray)],
    [1, home],
  ];
  const i = keys.findIndex(([k]) => k >= t);
  if (i <= 0) return home;
  const [k0, a] = keys[i - 1];
  const [k1, b] = keys[i];
  const f = smooth((t - k0) / (k1 - k0));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export function Sorter() {
  const base = useRef<THREE.Group>(null);
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const wrist = useRef<THREE.Group>(null);
  const fingers = useRef<THREE.Group>(null);
  const cube = useRef<THREE.Mesh>(null);
  const next = useRef<THREE.Mesh>(null);
  const done = useRef<(THREE.Mesh | null)[]>([]);
  const slats = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!base.current || !shoulder.current || !elbow.current || !wrist.current || !cube.current) return;
    const n = Math.floor(clock.elapsedTime / CYCLE);
    const t = (clock.elapsedTime % CYCLE) / CYCLE;
    const which = n % 3;
    const tip = path(t, TRAYS[which]);

    // Two-link inverse kinematics, so the grip lands exactly on the target.
    const dx = tip[0] - ARM[0];
    const dz = tip[2] - ARM[2];
    const r = Math.hypot(dx, dz);
    const h = tip[1] + GRIP - SHOULDER;
    const d = Math.min(Math.hypot(r, h), L1 + L2 - 0.01);
    const bend = Math.acos(THREE.MathUtils.clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    const lean = Math.atan2(r, h) - Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend));
    base.current.rotation.y = Math.atan2(-dz, dx);
    shoulder.current.rotation.z = -lean;
    elbow.current.rotation.z = -bend;
    wrist.current.rotation.z = -Math.PI + lean + bend;

    const held = t >= 0.31 && t < 0.77;
    fingers.current?.children.forEach((f, i) => {
      f.position.x = (i ? 1 : -1) * (held ? 0.205 : 0.27);
    });

    // The cube: waiting on the belt, then in the grip, then in its tray.
    (cube.current.material as THREE.MeshStandardMaterial).color.set(COLORS[which]);
    if (t < 0.31) cube.current.position.set(...PICK);
    else if (held) cube.current.position.set(...tip);
    else cube.current.position.set(...TRAYS[which]);

    // The next one rolls in as soon as the pick-up spot is clear, so it is
    // already waiting when the arm comes back.
    const arrive = smooth(THREE.MathUtils.clamp((t - 0.4) / 0.28, 0, 1));
    if (next.current) {
      next.current.visible = t >= 0.4;
      next.current.position.set(PICK[0] - 1.1 * (1 - arrive), PICK[1], PICK[2]);
      (next.current.material as THREE.MeshStandardMaterial).color.set(COLORS[(which + 1) % 3]);
    }

    // Trays fill up over three cycles, then are emptied.
    done.current.forEach((mesh, i) => {
      if (mesh) mesh.visible = i < which;
    });
    slats.current?.children.forEach((s, i) => {
      // The belt moves only while it is carrying a cube in.
      s.position.x = -3.15 + ((i * 0.3 + (n + arrive) * 1.1) % 1.8);
    });
  });

  const shell = { color: "#e9ebf0", metal: 0.35, rough: 0.28 };
  const dark = { color: "#24262c", metal: 0.7, rough: 0.35 };
  const joint = (radius: number, len: number) => <Cylinder args={[radius, radius, len]} rotation={[Math.PI / 2, 0, 0]} {...dark} />;

  return (
    <group>
      {/* conveyor */}
      <Box size={[2.2, 0.2, 0.65]} position={[-2.25, 0.11, PICK[2]]} {...dark} />
      <group ref={slats}>
        {Array.from({ length: 6 }, (_, i) => (
          <Box key={i} size={[0.06, 0.02, 0.56]} position={[0, 0.215, PICK[2]]} color="#50566a" metal={0.6} rough={0.4} />
        ))}
      </group>
      {/* one open tray per colour */}
      {TRAYS.map((p, i) => (
        <group key={i} position={[p[0], 0, p[2]]}>
          <Box size={[0.62, 0.05, 0.62]} position={[0, 0.03, 0]} color={COLORS[i]} rough={0.5} />
          {[
            [0, -0.3, 0.62, 0.04],
            [0, 0.3, 0.62, 0.04],
            [-0.3, 0, 0.04, 0.62],
            [0.3, 0, 0.04, 0.62],
          ].map(([x, z, w, depth], k) => (
            <Box key={k} size={[w, 0.16, depth]} position={[x, 0.1, z]} color={COLORS[i]} rough={0.5} />
          ))}
        </group>
      ))}
      {TRAYS.map((p, i) => (
        <mesh key={i} position={p} ref={(m) => void (done.current[i] = m)}>
          <boxGeometry args={[CUBE, CUBE, CUBE]} />
          <meshStandardMaterial color={COLORS[i]} roughness={0.35} />
        </mesh>
      ))}
      {[cube, next].map((ref, i) => (
        <mesh key={i} ref={ref}>
          <boxGeometry args={[CUBE, CUBE, CUBE]} />
          <meshStandardMaterial roughness={0.35} />
        </mesh>
      ))}

      <group position={ARM}>
        <Shadow position={[0, 0.003, 0]} size={[2.4, 2.4]} />
        <Cylinder args={[0.55, 0.62, 0.22]} position={[0, 0.11, 0]} {...dark} />
        <group ref={base} position={[0, 0.22, 0]}>
          <Cylinder args={[0.38, 0.45, 0.45]} position={[0, 0.22, 0]} {...shell} />
          <group ref={shoulder} position={[0, 0.55, 0]}>
            {joint(0.25, 0.7)}
            <Box size={[0.3, L1, 0.34]} radius={0.14} position={[0, L1 / 2, 0]} {...shell} />
            <group ref={elbow} position={[0, L1, 0]}>
              {joint(0.2, 0.56)}
              <Box size={[0.24, L2, 0.26]} radius={0.11} position={[0, L2 / 2, 0]} {...shell} />
              <group ref={wrist} position={[0, L2, 0]}>
                {joint(0.13, 0.38)}
                <Box size={[0.62, 0.12, 0.24]} position={[0, 0.22, 0]} {...dark} />
                <group ref={fingers}>
                  {[0, 1].map((i) => (
                    <Box key={i} size={[0.06, 0.3, 0.14]} position={[0, 0.42, 0]} color="#b9bdc6" metal={0.9} rough={0.3} />
                  ))}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------------------
 * The server room: one rack per skill group, one server per tool.
 * ------------------------------------------------------------------------- */
function Plate({ label, color, ink, size }: { label: string; color: string; ink: string; size: [number, number] }) {
  const { texture } = useMemo(
    () =>
      makeTexture(512, Math.round((512 * size[1]) / size[0]), (c) => {
        const { width, height } = c.canvas;
        c.fillStyle = color;
        c.fillRect(0, 0, width, height);
        c.fillStyle = ink;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `700 ${Math.round(height * 0.55)}px Segoe UI, system-ui, sans-serif`;
        c.fillText(label, width / 2, height / 2 + 2, width - 24);
      }),
    [label, color, ink, size],
  );
  return (
    <mesh>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const PLATE: [number, number] = [1.46, 0.34];
const SERVER: [number, number] = [1.14, 0.28];

export function ServerRoom({ accent }: { accent: string }) {
  // Tall screens stack the racks in two rows so the names stay readable.
  const tall = useThree((s) => s.size.width < s.size.height);
  const leds = useRef<THREE.Group[]>([]);
  useFrame(({ clock }) => {
    leds.current.forEach((rack, r) =>
      rack?.children.forEach((led, i) => {
        led.visible = Math.sin(clock.elapsedTime * (2 + ((i + r) % 4)) + i * 2.1 + r) > -0.5;
      }),
    );
  });
  const height = 5 * 0.46 + 0.35;
  return (
    <group>
      {stack.groups.map((group, r) => (
        <group key={group.group} position={tall ? [r < 3 ? (r - 1) * 1.68 : (r - 3.5) * 1.68, r < 3 ? height + 0.75 : 0, 0] : [(r - 2) * 1.68, 0, 0]}>
          {!(tall && r < 3) && <Shadow position={[0, 0.004, 0]} size={[2.1, 1.6]} />}
          <Box size={[1.6, height, 0.9]} position={[0, height / 2, 0]} color="#181a21" metal={0.5} rough={0.4} />
          <group position={[0, height + 0.24, 0.2]}>
            <Plate label={group.group} color={accent} ink="#07121a" size={PLATE} />
          </group>
          {Array.from({ length: 5 }, (_, i) => (
            <group key={i} position={[0, height - 0.38 - i * 0.46, 0.46]}>
              <Box size={[1.46, 0.4, 0.05]} color="#333846" metal={0.75} rough={0.35} />
              {group.items[i] && (
                <group position={[0.12, 0, 0.03]}>
                  <Plate label={group.items[i]} color="#10131c" ink="#e9eefb" size={SERVER} />
                </group>
              )}
            </group>
          ))}
          <group ref={(g) => void (g && (leds.current[r] = g))}>
            {group.items.map((item, i) => (
              <mesh key={item} position={[-0.59, height - 0.38 - i * 0.46, 0.495]}>
                <circleGeometry args={[0.04, 12]} />
                <meshBasicMaterial color={i % 2 ? "#5aa9ff" : "#5fe08a"} toneMapped={false} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* the cable tray that ties the room together */}
      {tall && <Box size={[5.2, 0.1, 1]} position={[0, height + 0.68, -0.05]} color="#2a2e3a" metal={0.8} rough={0.35} />}
      {!tall && <Box size={[8.6, 0.08, 0.5]} position={[0, height + 0.62, -0.2]} color="#2a2e3a" metal={0.8} rough={0.35} />}
      {!tall && stack.groups.map((group, r) => (
        <Cylinder
          key={group.group}
          args={[0.035, 0.035, 0.6]}
          position={[(r - 2) * 1.68, height + 0.32, -0.25]}
          color={["#4f8df0", "#f0a43c", "#3ecf8e", "#e5586a", "#a98bff"][r]}
          rough={0.5}
        />
      ))}
    </group>
  );
}
