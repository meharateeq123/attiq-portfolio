"use client";

import { useMemo } from "react";
import { ServerRoom, Sorter } from "./machines";
import { Desk, Laptop, Mug } from "./objects";
import { Glow, Panel, PaperPlane } from "./props";
import * as S from "./screens";
import { STEPS } from "./steps";
import { drawEditor } from "./textures";

type Maker = (accent: string) => ReturnType<typeof S.drawLoop>;

/** Three projects: one large above two. Four: a two by two wall. */
function Projects({ from, count, accent }: { from: number; count: 3 | 4; accent: string }) {
  const draws = useMemo(() => Array.from({ length: count }, (_, i) => S.drawProject(from + i, accent)), [from, count, accent]);
  if (count === 4) return <Wall draws={draws} accent={accent} />;
  return (
    <>
      <Panel draw={draws[0]} accent={accent} width={4.5} position={[0, 3.35, -0.4]} />
      <Panel draw={draws[1]} accent={accent} width={3.25} position={[-1.75, 0.55, 0.2]} rotation={[0, 0.16, 0]} phase={2} />
      <Panel draw={draws[2]} accent={accent} width={3.25} position={[1.75, 0.55, 0.2]} rotation={[0, -0.16, 0]} phase={4} />
    </>
  );
}

function Wall({ draws, accent }: { draws: ReturnType<Maker>[]; accent: string }) {
  return (
    <>
      {draws.map((draw, i) => (
        <Panel
          key={i}
          draw={draw}
          accent={accent}
          width={3.2}
          position={[i % 2 ? 1.75 : -1.75, i < 2 ? 2.85 : 0.5, 0]}
          rotation={[0, i % 2 ? -0.14 : 0.14, 0]}
          phase={i * 1.7}
        />
      ))}
    </>
  );
}
function Single({ make, accent, width, position }: { make: Maker; accent: string; width: number; position: [number, number, number] }) {
  const draw = useMemo(() => make(accent), [make, accent]);
  return <Panel stand draw={draw} accent={accent} width={width} position={position} rotation={[0, -0.12, 0]} />;
}

const BUILD: Maker[] = [S.drawAgentCard, S.drawFlowCard, S.drawRagCard, S.drawAppCard];

function Build({ accent }: { accent: string }) {
  const draws = useMemo(() => BUILD.map((make) => make(accent)), [accent]);
  return <Wall draws={draws} accent={accent} />;
}

function scene(id: (typeof STEPS)[number]["id"], accent: string) {
  switch (id) {
    case "hero":
      return (
        <>
          <Desk accent={accent} />
          <group scale={1.4}>
            <Laptop draw={drawEditor} position={[0, 0, 0]} rotation={[0, -0.25, 0]} />
          </group>
          <Mug position={[2.7, 0, 0.5]} />
        </>
      );
    case "about":
      return (
        <>
          <Desk accent={accent} />
          <Single make={S.drawArchitecture} accent={accent} width={5.6} position={[0, 2.25, -0.4]} />
          <Mug position={[2.4, 0, 0.6]} />
        </>
      );
    case "courses":
      return (
        <>
          <Desk accent={accent} />
          <Single make={S.drawNeural} accent={accent} width={5.6} position={[0, 2.3, -0.4]} />
        </>
      );
    case "build":
      return <Build accent={accent} />;
    case "agentic":
      return (
        <>
          <Desk accent={accent} />
          <Single make={S.drawLoop} accent={accent} width={3.9} position={[0.4, 3.35, -1.45]} />
          <Sorter />
        </>
      );
    case "work":
      return <Projects from={0} count={3} accent={accent} />;
    case "work-2":
      return <Projects from={3} count={4} accent={accent} />;
    case "stack":
      return (
        <group position={[-0.2, -2.69, 0]}>
          <ServerRoom accent={accent} />
        </group>
      );
    case "impact":
      return (
        <>
          <Desk accent={accent} />
          <Single make={S.drawRoadmap} accent={accent} width={5.6} position={[0, 2.3, -0.4]} />
        </>
      );
    case "contact":
      return (
        <>
          <Desk accent={accent} />
          <Single make={S.drawCompose} accent={accent} width={4.6} position={[0, 2, -0.4]} />
          <PaperPlane position={[0, 3.6, 0.2]} />
          <Mug position={[2.6, 0, 0.5]} />
        </>
      );
  }
}

/** One different scene at every stop. */
export function Station({ index }: { index: number }) {
  const { id, accent } = STEPS[index];
  return (
    <>
      <Glow color={accent} position={[0, 1.2, -3]} size={[12, 8]} />
      {scene(id, accent)}
    </>
  );
}
