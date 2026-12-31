import { REVEAL } from "../config/constants.js";

const TARGET_SELECTOR = [
  ".help-intro", ".command-list li", ".about-greeting", ".output-copy > p", ".year-group__heading",
  ".certificate-list > .certificate-entry", ".cv-preview", ".featured-project", ".project-collection__heading", ".contact-item", ".skill-card",
  ".strawberry-egg", ".hobby-item", ".empty-output", ".error-output"
].join(",");

const FRAME_SELECTOR = [
  ".history-entry__output",
  ".contact-list",
  ".skill-list"
].join(",");

export function prepareReveal(output, startedAt) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { duration: 0, completion: Promise.resolve() };
  }
  const elapsed = Math.max(0, Date.now() - startedAt);
  const targets = [...output.querySelectorAll(TARGET_SELECTOR)];
  const animated = [];
  const contentEnd = targets.length
    ? ((targets.length - 1) * REVEAL.stagger) + REVEAL.duration
    : 0;

  targets.forEach((target, index) => {
    const targetStart = index * REVEAL.stagger;
    const targetEnd = targetStart + REVEAL.duration;
    if (elapsed >= targetEnd) return;
    target.classList.add("reveal-line");
    target.style.animationDelay = `${targetStart - elapsed}ms`;
    animated.push(target);
  });

  const frames = [output, ...output.querySelectorAll(FRAME_SELECTOR)];
  [...new Set(frames)].forEach((frame) => {
    const firstContainedTarget = targets.findIndex((target) => frame.contains(target));
    const frameStart = frame === output
      ? contentEnd
      : Math.max(0, firstContainedTarget) * REVEAL.stagger;
    if (elapsed >= frameStart + REVEAL.duration) return;
    frame.classList.add("reveal-frame");
    frame.style.animationDelay = `${frameStart - elapsed}ms`;
    animated.push(frame);
  });

  if (!animated.length) return { duration: 0, completion: Promise.resolve() };
  const completion = waitForReveal(output).finally(() => {
    for (const element of animated) {
      element.classList.remove("reveal-line", "reveal-frame");
      element.style.removeProperty("animation-delay");
    }
  });
  return { duration: Math.max(0, contentEnd - elapsed), completion };
}

async function waitForReveal(output) {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const animations = output.getAnimations({ subtree: true });
  if (animations.length) await Promise.allSettled(animations.map(({ finished }) => finished));
}
