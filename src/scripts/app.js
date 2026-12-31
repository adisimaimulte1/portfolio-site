import { AUTO_SCROLL, COMMAND_HISTORY_LIMIT, SELECTORS } from "./config/constants.js";
import { loadCommandHistory, saveCommandHistory } from "./storage/history.js";
import { clearEntries, clearTerminalClearedState, loadEntries, loadScrollPosition, markTerminalCleared, saveEntries, saveScrollPosition } from "./storage/session.js";
import { resolveCommand } from "./terminal/commands.js";
import { createCommandEntry } from "./ui/renderers.js";
import { prepareReveal } from "./ui/reveal.js";
import { createScrollFollower, scrollInstantly } from "./ui/scroll.js";
import { initializeTheme } from "./ui/theme.js";
import { getPromptHtml, getShellCommand, loadShell, saveShell } from "./terminal/shells.js";

const elements = Object.freeze({
  themeButton: document.querySelector(SELECTORS.themeButton),
  terminal: document.querySelector(SELECTORS.terminal),
  form: document.querySelector(SELECTORS.terminalForm),
  input: document.querySelector(SELECTORS.terminalInput),
  history: document.querySelector(SELECTORS.terminalHistory),
  hint: document.querySelector(SELECTORS.terminalHint),
  shellHelpCommand: document.querySelector(SELECTORS.shellHelpCommand)
});

const entries = loadEntries();
const restoredScrollPosition = loadScrollPosition();
const commandHistory = loadCommandHistory();
const SCROLLING_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

let historyPosition = commandHistory.length;
let currentShell = loadShell();
let previousInputLength = elements.input.value.length;

let inputScrollStarted = false;
let inputScrollTask = null;
let inputScrollCompletion = null;
const inputScroller = createScrollFollower(() => document.documentElement.scrollHeight);

const usesTouchKeyboard = window.matchMedia("(hover: none) and (pointer: coarse)");
usesTouchKeyboard.addEventListener("change", updateIdleCaret);

initializeTheme(elements.themeButton);
updatePrompt();

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

initializeTerminal();

let scrollSaveTimer;

window.addEventListener(
  "scroll",
  () => {
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(() => saveScrollPosition(window.scrollY), 150);
  },
  { passive: true }
);

window.addEventListener("pagehide", () => {
  clearTimeout(scrollSaveTimer);
  saveScrollPosition(window.scrollY);
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const command = elements.input.value.trim();
  if (!command || isPromptHidden()) return;

  if (usesTouchKeyboard.matches && document.activeElement === elements.input) {
    elements.input.blur();
  }

  elements.input.value = "";
  resetInputScroll();
  resizeCommandInput();

  commandHistory.push(command);
  commandHistory.splice(0, Math.max(0, commandHistory.length - COMMAND_HISTORY_LIMIT));
  saveCommandHistory(commandHistory);
  historyPosition = commandHistory.length;

  const executionShell = currentShell;
  const result = resolveCommand(command, { shell: executionShell });

  if (result.shouldClear) {
    entries.length = 0;
    historyPosition = commandHistory.length;

    elements.history.replaceChildren();

    if (elements.hint.hidden) revealHint();

    clearEntries();
    markTerminalCleared();

    showPrompt(false);
    resetTerminalViewport();
    return;
  }

  elements.hint.hidden = true;

  const entryRecord = {
    command,
    startedAt: Date.now(),
    shell: executionShell
  };

  if (result.nextShell) {
    currentShell = result.nextShell;
    saveShell(currentShell);
    updatePrompt();
  }

  clearTerminalClearedState();

  entries.push(entryRecord);
  saveEntries(entries);

  await renderEntry(entryRecord, result.html, {
    centerAfter: false,
    followOutput: true
  });
});

elements.input.addEventListener("keydown", (event) => {
  if (event.isComposing) return;

  if (event.key === "Enter") {
    event.preventDefault();
    elements.form.requestSubmit();
    return;
  }

  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;

  event.preventDefault();

  historyPosition += event.key === "ArrowUp" ? -1 : 1;
  historyPosition = Math.max(0, Math.min(commandHistory.length, historyPosition));

  elements.input.value = commandHistory[historyPosition] || "";

  requestAnimationFrame(moveCommandCaretToEnd);
});

elements.input.addEventListener("beforeinput", (event) => {
  if (isPromptHidden()) {
    event.preventDefault();
    return;
  }

  if (
    !event.isComposing &&
    ["insertParagraph", "insertLineBreak"].includes(event.inputType)
  ) {
    event.preventDefault();
    elements.form.requestSubmit();
  }
});

elements.input.addEventListener("paste", (event) => {
  event.preventDefault();

  const text = event.clipboardData
    .getData("text/plain")
    .replace(/[\r\n]+/g, " ");

  elements.input.setRangeText(
    text,
    elements.input.selectionStart,
    elements.input.selectionEnd,
    "end"
  );

  resizeCommandInput();
});

elements.input.addEventListener("drop", (event) => {
  event.preventDefault();
});

function moveCommandCaretToEnd() {
  elements.input.setSelectionRange(
    elements.input.value.length,
    elements.input.value.length
  );

  resizeCommandInput();
}

function resizeCommandInput(forceRemeasure = false) {
  const promptWidth = elements.form
    .querySelector(".prompt")
    .getBoundingClientRect().width;

  elements.form.style.setProperty("--prompt-width", `${promptWidth}px`);
  elements.input.style.setProperty("--prompt-width", `${promptWidth}px`);

  const inputLength = elements.input.value.length;
  const mayHaveShrunk = inputLength < previousInputLength;

  if (forceRemeasure || mayHaveShrunk) {
    elements.input.style.height = "0px";
  }

  const requiredHeight = elements.input.scrollHeight;

  if (
    forceRemeasure ||
    mayHaveShrunk ||
    requiredHeight > elements.input.clientHeight
  ) {
    elements.input.style.height = `${requiredHeight}px`;
  }

  previousInputLength = inputLength;
}

elements.input.addEventListener("input", () => resizeCommandInput());
elements.input.addEventListener("input", updateIdleCaret);
elements.input.addEventListener("input", followInputToPageEnd);

elements.input.addEventListener("focus", updateIdleCaret);
elements.input.addEventListener("blur", updateIdleCaret);

function followInputToPageEnd() {
  if (!elements.input.value) {
    resetInputScroll();
    return;
  }

  if (!inputScrollStarted) {
    inputScrollStarted = true;
    window.visualViewport?.addEventListener("resize", settleInputAfterViewportResize);
  }

  if (inputScrollTask) return;
  lockScrollInput();
  const task = inputScroller.follow();
  inputScrollTask = task;
  task.then(() => {
    if (inputScrollTask !== task) return;
    inputScrollTask = null;
    unlockScrollInput();

    const completion = inputScrollCompletion;
    inputScrollCompletion = null;
    completion?.();
  });
}

function resetInputScroll() {
  inputScrollStarted = false;
  inputScrollTask = null;
  inputScrollCompletion = null;
  inputScroller.stop();

  window.visualViewport?.removeEventListener(
    "resize",
    settleInputAfterViewportResize
  );

  unlockScrollInput();
}

function settleInputAfterViewportResize() {
  if (inputScrollStarted) followInputToPageEnd();
}

function blockPointerScroll(event) {
  event.preventDefault();
}

function blockKeyboardScroll(event) {
  if (event.target === elements.input || !SCROLLING_KEYS.has(event.key)) return;

  event.preventDefault();
  event.stopPropagation();
}

function lockScrollInput() {
  document.documentElement.classList.add("is-auto-scrolling");
  window.addEventListener("wheel", blockPointerScroll, {
    passive: false
  });

  window.addEventListener("touchmove", blockPointerScroll, {
    passive: false
  });

  window.addEventListener("keydown", blockKeyboardScroll, true);
}

function unlockScrollInput() {
  document.documentElement.classList.remove("is-auto-scrolling");
  window.removeEventListener("wheel", blockPointerScroll);
  window.removeEventListener("touchmove", blockPointerScroll);
  window.removeEventListener("keydown", blockKeyboardScroll, true);
}

function updateIdleCaret() {
  elements.form.classList.toggle(
    "terminal__form--idle-caret",
    usesTouchKeyboard.matches &&
      !elements.input.value &&
      document.activeElement !== elements.input
  );
}

let commandInputWidth = 0;

const commandInputObserver = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === commandInputWidth) return;

  commandInputWidth = entry.contentRect.width;
  resizeCommandInput(true);
});

commandInputObserver.observe(elements.input, {
  box: "content-box"
});

const collectionAnimations = new WeakMap();

function toggleCollection(collection) {
  const list = collection.querySelector(".project-list, .certificate-collection__content, .year-group__entries");
  const isCertificate = collection.matches(".certificate-collection");
  const isOpen = isCertificate ? !list.hidden : collection.open;

  function setOpen(open) {
    if (isCertificate) {
      collection.classList.toggle("is-open", open);
      list.hidden = !open;
    } else {
      collection.open = open;
    }
  }

  const active = collectionAnimations.get(collection);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const opening = active ? active.playbackRate < 0 : !isOpen;
    active?.cancel();
    collectionAnimations.delete(collection);
    collection.classList.remove("is-closing");
    setOpen(opening);
    return;
  }

  if (active) {
    active.reverse();
    collection.classList.toggle("is-closing");
    return;
  }

  const expanding = !isOpen;
  setOpen(true);
  collection.classList.toggle("is-closing", !expanding);
  const height = list.getBoundingClientRect().height;
  const duration = Math.min(650, 400 + height / 30);
  const animation = list.animate(
    [{ height: "0px" }, { height: `${height}px` }],
    { duration, easing: "cubic-bezier(.42,0,.24,1)", fill: "both" }
  );
  if (!expanding) animation.reverse();
  collectionAnimations.set(collection, animation);
  animation.onfinish = () => {
    if (collectionAnimations.get(collection) !== animation) return;
    setOpen(animation.playbackRate > 0);
    collection.classList.remove("is-closing");
    animation.cancel();
    collectionAnimations.delete(collection);
  };
}

elements.history.addEventListener("keydown", (event) => {
  if (event.target.matches(".project-collection__heading") && ["Enter", " "].includes(event.key)) {
    event.preventDefault();
  }
});

elements.history.addEventListener("click", (event) => {
  const certificateLink = event.target.closest(".certificate-ticket a");
  if (certificateLink) {
    const ticket = certificateLink.closest(".certificate-ticket");
    certificateLink.blur();
    if (ticket.matches(":hover")) {
      ticket.classList.add("is-dismissed");
      ticket.addEventListener("pointerleave", () => ticket.classList.remove("is-dismissed"), { once: true });
    }
    return;
  }

  const certificateToggle = event.target.closest(".certificate-collection__stack, .certificate-collection__control");
  if (certificateToggle) {
    const collection = certificateToggle.closest(".certificate-collection");
    toggleCollection(collection);
    const expanded = collection.matches(".is-open:not(.is-closing)");
    for (const control of collection.querySelectorAll(".certificate-collection__heading button")) {
      control.setAttribute("aria-expanded", String(expanded));
    }
    return;
  }

  const heading = event.target.closest(".project-collection__heading, .year-group__heading");
  if (heading) {
    event.preventDefault();
    toggleCollection(heading.closest("details"));
    return;
  }

  const featured = event.target.closest("[data-project]");
  if (featured) {
    const output = featured.closest(".history-entry__output");
    const card = output.querySelector(`[data-project-id="${featured.dataset.project}"]`);
    const collection = card.closest("details");
    collectionAnimations.get(collection)?.cancel();
    collectionAnimations.delete(collection);
    collection.classList.remove("is-closing");
    collection.open = true;
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: "start" });
    return;
  }

  const button = event.target.closest("[data-command]");

  if (!button || isPromptHidden()) return;

  resetInputScroll();

  elements.input.value = button.dataset.command;

  moveCommandCaretToEnd();

  if (usesTouchKeyboard.matches) {
    inputScrollCompletion = () => {
      elements.input.focus();

      moveCommandCaretToEnd();

      requestAnimationFrame(moveCommandCaretToEnd);
    };

    followInputToPageEnd();
  } else {
    elements.input.focus({
      preventScroll: true
    });

    followInputToPageEnd();
  }
});

elements.terminal.addEventListener("click", (event) => {
  if (usesTouchKeyboard.matches && event.target.closest(".history-entry__output")) return;

  if (
    !isPromptHidden() &&
    !event.target.closest("button, a, summary")
  ) {
    elements.input.focus({
      preventScroll: true
    });
  }
});

async function initializeTerminal() {
  if (!entries.length) {
    elements.hint.hidden = false;
    showPrompt(false);
    return;
  }

  elements.hint.hidden = true;

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];

    const entryShell = entry.shell || "powershell";

    const { html } = resolveCommand(entry.command, {
      isReplay: true,
      shell: entryShell
    });

    const isLastEntry = index === entries.length - 1;

    await renderEntry(entry, html, {
      showAfter: isLastEntry,
      restorePosition: isLastEntry
    });
  }
}

async function renderEntry(entryRecord, html, options = {}) {
  const {
    centerAfter = false,
    followOutput = false,
    restorePosition = false,
    showAfter = true
  } = options;

  hidePrompt();

  const { entry, output } = createCommandEntry(
    entryRecord.command,
    html,
    entryRecord.shell || "powershell"
  );

  elements.history.append(entry);

  if (restorePosition) {
    requestAnimationFrame(() => {
      scrollInstantly(restoredScrollPosition);
    });
  }

  const reveal = prepareReveal(
    output,
    entryRecord.startedAt
  );

  if (followOutput) {
    await followOutputNaturally(output, reveal);
  } else {
    await reveal;
  }

  if (showAfter) {
    showPrompt(centerAfter);
  }
}

function hidePrompt() {
  if (
    usesTouchKeyboard.matches &&
    document.activeElement === elements.input
  ) {
    elements.input.blur();
  }

  elements.form.classList.add(
    "terminal__form--busy"
  );

  updateIdleCaret();
}

function showPrompt(center) {
  elements.form.hidden = false;

  elements.form.classList.remove(
    "terminal__form--busy"
  );

  resizeCommandInput();

  if (!usesTouchKeyboard.matches) {
    elements.input.focus({
      preventScroll: true
    });
  }

  updateIdleCaret();

  if (center) {
    elements.form.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

function isPromptHidden() {
  return (
    elements.form.hidden ||
    elements.form.classList.contains(
      "terminal__form--busy"
    )
  );
}

function resetTerminalViewport() {
  clearTimeout(scrollSaveTimer);

  saveScrollPosition(0);

  const resetScroll = () => {
    if (entries.length || elements.input.value) return;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant"
    });
  };

  resetScroll();

  requestAnimationFrame(() => {
    requestAnimationFrame(resetScroll);
  });

  if (
    !usesTouchKeyboard.matches ||
    !window.visualViewport
  ) {
    return;
  }

  const settleViewport = () => {
    resetScroll();
  };

  window.visualViewport.addEventListener(
    "resize",
    settleViewport
  );

  setTimeout(() => {
    window.visualViewport.removeEventListener(
      "resize",
      settleViewport
    );

    resetScroll();
  }, 500);
}

async function followOutputNaturally(output, revealPromise) {
  let latestTarget = null;
  let finished = false;

  const scroller = createScrollFollower(() => {
    if (finished) return document.documentElement.scrollHeight;
    if (!latestTarget) return window.scrollY;

    const bottom = window.scrollY + latestTarget.getBoundingClientRect().bottom;
    return Math.max(window.scrollY, bottom - window.innerHeight + AUTO_SCROLL.viewportMargin);
  });

  function handleRevealStart(event) {
    if (event.animationName !== "terminal-reveal" || !event.target.classList.contains("reveal-line")) return;
    latestTarget = event.target;
    scroller.follow();
  }

  // Visible media can load immediately; collapsed collections retain lazy loading.
  // Their reserved dimensions let the reveal and scroll finish independently of decoding.
  output.querySelectorAll("img:not(details:not([open]) img, [hidden] img)").forEach((image) => {
    image.loading = "eager";
  });

  lockScrollInput();
  output.addEventListener("animationstart", handleRevealStart);

  try {
    await revealPromise;
    finished = true;
    await scroller.follow();
  } finally {
    output.removeEventListener("animationstart", handleRevealStart);
    scroller.stop();
    unlockScrollInput();
  }
}

function revealHint() {
  elements.hint.hidden = false;

  elements.hint.classList.remove(
    "reveal-line"
  );

  elements.hint.style.animationDelay =
    "0ms";

  void elements.hint.offsetWidth;

  elements.hint.classList.add(
    "reveal-line"
  );

  elements.hint.addEventListener(
    "animationend",
    () => {
      elements.hint.classList.remove(
        "reveal-line"
      );

      elements.hint.style.removeProperty(
        "animation-delay"
      );
    },
    { once: true }
  );
}

function updatePrompt() {
  elements.form.querySelector(
    ".prompt"
  ).outerHTML =
    getPromptHtml(
      currentShell
    );

  elements.shellHelpCommand.textContent =
    getShellCommand(
      currentShell,
      "help"
    );

  elements.hint.textContent =
    currentShell === "linux"
      ? "Enter a command or select one from the man page. Use ↑ and ↓ for command history."
      : "Enter a command or select one from the help list. Use ↑ and ↓ for command history.";

  elements.input.setAttribute(
    "aria-label",
    currentShell === "linux"
      ? "Enter a Linux portfolio command"
      : "Enter a PowerShell portfolio command"
  );
}
