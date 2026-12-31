import { AUTO_SCROLL } from "../config/constants.js";

export function scrollInstantly(top) {
  window.scrollTo({ top, behavior: "instant" });
}

// Follow a moving destination without restarting the motion whenever it changes.
export function createScrollFollower(getDestination) {
  let frame = null;
  let pending = null;
  let complete = null;
  let position = 0;
  let velocity = 0;
  let previousTime = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    pending = null;
    complete?.();
    complete = null;
  }

  function advance(timestamp) {
    const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const target = Math.max(0, Math.min(maximum, getDestination()));
    const actual = window.scrollY;

    // Resynchronize if the viewport resized or the browser adjusted the scroll.
    if (Math.abs(actual - position) > 2) {
      position = actual;
      velocity = 0;
    }

    const elapsed = Math.min(.1, Math.max(0, (timestamp - previousTime) / 1000));
    previousTime = timestamp;

    const offset = position - target;
    const response = AUTO_SCROLL.response;
    const decay = Math.exp(-response * elapsed);
    const momentum = velocity + response * offset;
    const remaining = (offset + momentum * elapsed) * decay;
    velocity = (velocity - response * momentum * elapsed) * decay;

    // Critically damped motion keeps velocity continuous as output is revealed.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        offset * remaining < 0 ||
        (Math.abs(remaining) <= AUTO_SCROLL.positionTolerance && Math.abs(velocity) < response)) {
      scrollInstantly(target);
      stop();
      return;
    }

    position = Math.max(0, Math.min(maximum, target + remaining));
    scrollInstantly(position);
    frame = requestAnimationFrame(advance);
  }

  function follow() {
    if (pending) return pending;
    position = window.scrollY;
    velocity = 0;
    previousTime = performance.now();
    pending = new Promise((resolve) => { complete = resolve; });
    frame = requestAnimationFrame(advance);
    return pending;
  }

  return { follow, stop };
}

export function scrollOutputToEnd(revealDuration) {
  const start = window.scrollY;
  const pageEnd = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const distance = Math.max(0, pageEnd() - start);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scrollInstantly(pageEnd());
    return Promise.resolve();
  }

  const duration = Math.max(
    revealDuration,
    AUTO_SCROLL.outputMinimumDuration,
    distance / AUTO_SCROLL.outputSpeed * 1000 + 160
  );

  return new Promise((resolve) => {
    const startedAt = performance.now();

    function advance(timestamp) {
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      scrollInstantly(start + (pageEnd() - start) * eased);

      if (progress === 1) {
        resolve();
      } else {
        requestAnimationFrame(advance);
      }
    }

    requestAnimationFrame(advance);
  });
}
