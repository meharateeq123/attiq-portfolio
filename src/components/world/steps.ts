/** The stops of the tour, in order, each with the colour of its light. */
export const STEPS = [
  { id: "hero", label: "Home", accent: "#6ea8ff" },
  { id: "about", label: "About", accent: "#47d7e8" },
  { id: "courses", label: "Coursework", accent: "#ffd166" },
  { id: "build", label: "What I build", accent: "#a98bff" },
  { id: "agentic", label: "Agents", accent: "#4ade9a" },
  { id: "work", label: "Work", accent: "#ff7ab0" },
  { id: "work-2", label: "More work", accent: "#ffb454" },
  { id: "stack", label: "Stack", accent: "#47d7e8" },
  { id: "impact", label: "Journey", accent: "#a98bff" },
  { id: "contact", label: "Contact", accent: "#6ea8ff" },
] as const;

export const indexOf = (id: (typeof STEPS)[number]["id"]) => STEPS.findIndex((s) => s.id === id);

/** World position of stop `i`: one long studio, left to right. */
export const stationAt = (i: number): [number, number, number] => [i * 17, 0, 0];
