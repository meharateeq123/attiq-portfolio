/**
 * Runs `play` the first time the slide holding `el` appears (see Stage). Inside
 * a fixed panel, scroll positions say nothing about what is on screen.
 */
export function whenShown(el: Element, play: () => void): () => void {
  const panel = el.closest<HTMLElement>("[data-panel]");
  if (!panel || panel.dataset.shown !== undefined) {
    play();
    return () => {};
  }
  panel.addEventListener("slide:enter", play, { once: true });
  return () => panel.removeEventListener("slide:enter", play);
}
