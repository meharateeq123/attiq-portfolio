"use client";

import { Fragment, type ReactNode } from "react";
import { about, agentic, capabilities, contact, coursework, heroStats, impact, profile, stack, work, type Project } from "@/config/site";
import { indexOf } from "./steps";

/** Each letter on its own, so the name can arrive one character at a time. */
function Letters({ text, from }: { text: string; from: number }) {
  let n = from;
  return text.split(" ").map((word, w) => (
    <Fragment key={w}>
      {w > 0 && " "}
      <span className="w-word">
        {word.split("").map((ch, i) => (
          <span key={i} className="w-ch" style={{ animationDelay: `${0.2 + n++ * 0.055}s` }}>
            {ch}
          </span>
        ))}
      </span>
    </Fragment>
  ));
}

function Title({ kicker, lines }: { kicker: string; lines: readonly string[] }) {
  return (
    <>
      <p className="w-kicker">{kicker}</p>
      <h2 className="w-title">
        {lines.map((l) => (
          <span key={l}>{l} </span>
        ))}
      </h2>
    </>
  );
}

const List = ({ items }: { items: readonly (readonly [string, string])[] }) => (
  <ul className="w-list">
    {items.map(([k, v]) => (
      <li key={k}>
        <b>{k}</b>
        <span>{v}</span>
      </li>
    ))}
  </ul>
);

const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

function Projects({ from, to, part }: { from: number; to: number; part: string }) {
  const projects: readonly Project[] = work.projects;
  return (
    <>
      <Title kicker={`${work.index} · ${work.eyebrow} · ${part}`} lines={work.headline} />
      <ul className="w-list w-projects">
        {projects.slice(from, to).map((p) => (
          <li key={p.title}>
            <b>
              {p.title}
              {p.demo !== "#" ? <Out href={p.demo}>Visit ↗</Out> : p.code !== "#" && <Out href={p.code}>GitHub ↗</Out>}
            </b>
            <span>{p.summary}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const SUBJECT = encodeURIComponent("Let's work together");
const GMAIL = `https://mail.google.com/mail/?view=cm&fs=1&to=${profile.email}&su=${SUBJECT}`;

/**
 * Opens a message already addressed to me. Computers often have no mail program
 * set up, so they get Gmail's compose window; phones get their own mail app.
 */
function Mail({ className, children }: { className: string; children: string }) {
  return (
    <a
      className={className}
      href={GMAIL}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (!window.matchMedia("(pointer: coarse)").matches) return;
        e.preventDefault();
        window.location.href = `mailto:${profile.email}?subject=${SUBJECT}`;
      }}
    >
      {children}
    </a>
  );
}

/** One caption per stop, in the order of STEPS. All text comes from config. */
export function captions(go: (step: number) => void): ReactNode[] {
  return [
    <div key="hero">
      <p className="w-kicker">{profile.eyebrow}</p>
      <h1 className="w-title w-name" aria-label={profile.name}>
        <small aria-hidden>
          <Letters text={profile.nameLines[0]} from={0} />
        </small>
        <span aria-hidden>
          <Letters text={profile.nameLines[1]} from={profile.nameLines[0].length} />
        </span>
      </h1>
      <p className="w-role">{profile.role}</p>
      <p className="w-body">{profile.tagline}</p>
      <div className="w-actions">
        <button className="w-btn w-solid" onClick={() => go(indexOf("work"))}>
          View My Work →
        </button>
        <button className="w-btn" onClick={() => go(indexOf("contact"))}>
          Let&apos;s Talk
        </button>
      </div>
      <div className="w-stats">
        {heroStats.map((s) => (
          <div key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>,
    <div key="about">
      <Title kicker={`${about.index} · ${about.eyebrow}`} lines={about.headline} />
      {about.body.map((b) => (
        <p key={b} className="w-body">
          {b}
        </p>
      ))}
      <List items={about.pillars.map((p) => [p.title, p.note] as const)} />
    </div>,
    <div key="courses">
      <Title kicker={`${coursework.index} · ${coursework.eyebrow}`} lines={coursework.headline} />
      <p className="w-body">{coursework.body}</p>
      {coursework.groups.map((g) => (
        <div key={g.group} className="w-group">
          <h3>{g.group}</h3>
          <ul className="w-chips">
            {g.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>,
    <div key="build">
      <Title kicker={`${capabilities.index} · ${capabilities.eyebrow}`} lines={capabilities.headline} />
      <p className="w-body">{capabilities.body}</p>
      <List items={capabilities.items.map((i) => [i.title, i.long] as const)} />
    </div>,
    <div key="agentic">
      <Title kicker={`${agentic.index} · ${agentic.eyebrow}`} lines={agentic.headline} />
      <p className="w-body">{agentic.body}</p>
      <List items={agentic.steps.map((s) => [`${s.k} ${s.title}`, s.desc] as const)} />
    </div>,
    <div key="work">
      <Projects from={0} to={3} part="1 / 2" />
    </div>,
    <div key="work-2">
      <Projects from={3} to={7} part="2 / 2" />
    </div>,
    <div key="stack">
      <Title kicker={`${stack.index} · ${stack.eyebrow}`} lines={stack.headline} />
      <p className="w-body">{stack.body}</p>
      <List items={stack.groups.map((g) => [g.group, g.items.join(" · ")] as const)} />
    </div>,
    <div key="impact">
      <Title kicker={`${impact.index} · ${impact.eyebrow}`} lines={impact.headline} />
      <p className="w-body">{impact.body}</p>
      <List items={impact.outcomes.map((o) => [o.title, o.desc] as const)} />
    </div>,
    <div key="contact">
      <Title kicker={`${contact.index} · ${contact.eyebrow}`} lines={contact.headline} />
      <p className="w-body">{contact.body}</p>
      <Mail className="w-mail">{profile.email}</Mail>

      <div className="w-actions">
        <Mail className="w-btn w-solid">Send an email</Mail>

        <button
          className="w-btn"
          onClick={(e) => {
            const button = e.currentTarget;
            void navigator.clipboard?.writeText(profile.email).then(() => (button.textContent = "Copied ✓"));
          }}
        >
          Copy
        </button>
        {contact.socials
          .filter((s) => (s.href as string) !== "")
          .map((s) => (
            <a key={s.label} className="w-btn" href={s.href} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          ))}
      </div>
      <p className="w-foot">
        © {new Date().getFullYear()} {profile.name} · {profile.location}
      </p>
    </div>,
  ];
}
