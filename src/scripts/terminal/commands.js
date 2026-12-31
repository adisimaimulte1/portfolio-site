import { SHELLS, THEMES } from "../config/constants.js";
import { PORTFOLIO_ITEMS } from "../data/portfolio.js";
import { PROJECTS as PROJECT_DATA } from "../data/projects.js";
import { CONTACTS } from "../data/contact.js";
import { SKILLS } from "../data/skills.js";
import { LINUX_HIDDEN_COMMANDS, POWERSHELL_HIDDEN_COMMANDS } from "../data/easter-eggs.js";
import { setAccentTheme } from "../ui/theme.js";
import { createAboutOutput, createCertificatesOutput, createContactOutput, createCvOutput, createErrorOutput, createHelpOutput, createHiddenHelpOutput, createOptionsOutput, createPortfolioOutput, createProjectsOutput, createSkillsOutput } from "../ui/renderers.js";
import { resolveEasterEgg } from "./easter-eggs.js";
import { getPublicCommands, getShellCommand, parseShellCommand } from "./shells.js";

const PROJECTS = Object.freeze(PROJECT_DATA.map((project) => project.id === "phronima-v3" ? {
  ...project,
  summary: "A competition-built evolution of Phronima V2 that kept the same core architecture while strengthening the intake and upgrading the outtake for faster motors, reliable homing, and easier maintenance.",
  details: [
    "Added a second outtake motor so higher-RPM motors could be used while retaining enough torque to lift the robot.",
    "Removed the second set of hanging hooks after the previous setup lacked the torque to lift onto the second bar, focusing the mechanism on the achievable climb.",
    "Redesigned the structural plates and reinforced the intake after one-sided stringing let it twist in real use and break an aluminum connection part.",
    "Added touch sensors for homing, restrung the outtake, and replaced the 3D-printed cover with a plexiglass panel that was easier to remove for service."
  ],
  tags: ["Fusion 360", "FTC", "CAD", "Mecanum", "Dual-Motor Outtake", "Touch Sensors", "Plexiglass", "Mechanical Iteration"]
} : project.id === "sideswipe-v3" ? {
  ...project,
  links: project.links.map((link) => link.label === "Additional robot videos"
    ? { ...link, label: "Driver POV Videos" }
    : link)
} : project.id === "phronima-v4" ? {
  ...project,
  links: [
    ...project.links.slice(0, 1),
    { label: "Robot code", href: "https://github.com/exorosFTC/IntoTheDeeP" },
    ...project.links.slice(1)
  ]
} : project));

const OPTIONS = Object.freeze({
  projects: [
    { flag: "--all", alias: "-a", description: "Show every project" },
    { flag: "--latest", alias: "-l", description: "Show projects from the current year" },
    { flag: "--year", alias: "-y", description: "Filter by year" },
    { flag: "--category", alias: "-t", description: "Filter by CAD, Software, Marketing, or Robotics" },
    { flag: "--competition", alias: "-c", description: "Filter by FTC, FLL, or InfoEducație" },
    { flag: "--search", alias: "-s", description: "Search project names, descriptions, and tags" }
  ],
  awards: [
    { flag: "--all", alias: "-a", description: "Show every award" },
    { flag: "--latest", alias: "-l", description: "Show awards from the latest year" },
    { flag: "--year", alias: "-y", description: "Filter awards by year" },
    { flag: "--competition", alias: "-c", description: "Filter awards by competition" },
    { flag: "--medals", alias: "-m", description: "Show medal-winning results" },
    { flag: "--search", alias: "-s", description: "Search placements, stages, and categories" }
  ],
  theme: [
    { flag: "--light", alias: "-l", description: "Use the orange accent" },
    { flag: "--dark", alias: "-d", description: "Use the purple accent" }
  ]
});

export function resolveCommand(rawCommand, { isReplay = false, shell = SHELLS.powershell } = {}) {
  const normalizedRaw = rawCommand.trim().toLowerCase();
  if (shell === SHELLS.powershell && normalizedRaw === "linux") {
    return { shouldClear: false, nextShell: SHELLS.linux, html: `<p class="output-copy">Linux terminal activated. Type <strong class="accent">man</strong> to explore.</p>` };
  }
  if (shell === SHELLS.linux && normalizedRaw === "powershell") {
    return { shouldClear: false, nextShell: SHELLS.powershell, html: `<p class="output-copy">Windows PowerShell restored. Type <strong class="accent">help</strong> to explore.</p>` };
  }

  const easterEggOutput = resolveEasterEgg(rawCommand, shell);
  if (easterEggOutput) return { shouldClear: false, html: easterEggOutput };

  const { action, args } = parseShellCommand(rawCommand, shell);
  const [normalizedOption = "", ...values] = args.map((value) => value.toLowerCase());

  if (action === "clear") return { shouldClear: true, html: "" };
  if (OPTIONS[action] && !normalizedOption) {
    return { shouldClear: false, html: createOptionsOutput(getShellCommand(shell, action), OPTIONS[action]) };
  }

  const handlers = {
    help: () => resolveHelp(normalizedOption, shell),
    about: () => createAboutOutput(),
    projects: () => resolveProjects(normalizedOption, values),
    awards: () => resolveAwards(normalizedOption, values),
    skills: () => resolveSkills(normalizedOption),
    contact: () => resolveContact(normalizedOption),
    certificates: () => createCertificatesOutput(PORTFOLIO_ITEMS),
    cv: () => createCvOutput(),
    theme: () => resolveTheme(normalizedOption, isReplay)
  };

  return {
    shouldClear: false,
    html: handlers[action]?.() || createErrorOutput(rawCommand.trim(), getShellCommand(shell, "help"))
  };
}

function resolveHelp(option, shell) {
  if (!option) return createHelpOutput(getPublicCommands(shell));
  if (["--hidden", "-h"].includes(option)) {
    const commands = shell === SHELLS.linux ? LINUX_HIDDEN_COMMANDS : POWERSHELL_HIDDEN_COMMANDS;
    return createHiddenHelpOutput(commands);
  }
  const helpCommand = getShellCommand(shell, "help");
  return createOptionError(`${helpCommand} ${option}`, `Use ${helpCommand}, ${helpCommand} --hidden, or ${helpCommand} -h.`);
}

function resolvePortfolio(items, label, option, values) {
  if (["--all", "-a"].includes(option)) return createPortfolioOutput(items, label);
  if (["--year", "-y"].includes(option)) {
    const year = Number(values[0]);
    if (!year) return createOptionError(`${label} ${option}`, "Add a year, for example: 2025");
    return createPortfolioOutput(items.filter((item) => item.year === year), `${label} from ${year}`);
  }
  if (["--competition", "-c"].includes(option)) {
    const query = normalizeSearch(values.join(" "));
    if (!query) return createOptionError(`${label} ${option}`, "Add a competition name after the option.");
    return createPortfolioOutput(items.filter((item) => normalizeSearch(item.competition).includes(query)), `${label} matching “${values.join(" ")}”`);
  }
  return createOptionError(`${label} ${option}`, `Type ${label} to see the available options.`);
}

function resolveProjects(option, values) {
  if (["--all", "-a"].includes(option)) return createProjectsOutput(PROJECTS, "projects", { showFeatured: true });
  if (["--search", "-s"].includes(option)) {
    const query = normalizeSearch(values.join(" "));
    if (!query) return createOptionError(`projects ${option}`, "Add a search term after the option.");
    const matches = PROJECTS.filter((project) => normalizeSearch([
      project.title, project.summary, ...project.details, ...project.tags, ...project.categories, project.competition
    ].join(" ")).includes(query));
    return createProjectsOutput(matches);
  }
  if (["--latest", "-l"].includes(option)) {
    const currentYear = new Date().getFullYear();
    return createProjectsOutput(PROJECTS.filter(({ year }) => year === currentYear), `projects from ${currentYear}`);
  }
  if (["--year", "-y"].includes(option)) {
    const year = Number(values[0]);
    if (!year) return createOptionError(`projects ${option}`, "Add a year, for example: 2026");
    return createProjectsOutput(PROJECTS.filter((project) => project.year === year), `projects from ${year}`);
  }
  if (["--category", "-t"].includes(option)) {
    const rawQuery = values.join(" ");
    const query = normalizeSearch(rawQuery);
    if (!query) return createOptionError(`projects ${option}`, "Add a category such as CAD, Software, Marketing, or Robotics.");
    const matches = PROJECTS.filter((project) => project.categories.some((category) => normalizeSearch(category) === query));
    return createProjectsOutput(matches, `projects matching “${rawQuery}”`);
  }
  if (["--competition", "-c"].includes(option)) {
    const rawQuery = values.join(" ");
    const query = normalizeSearch(rawQuery);
    if (!query) return createOptionError(`projects ${option}`, "Add a competition such as FTC, FLL, or InfoEducație.");
    const matches = PROJECTS.filter((project) => normalizeSearch(project.competition) === query);
    return createProjectsOutput(matches, `projects from ${rawQuery}`);
  }
  return createOptionError(`projects ${option}`, "Type projects to see the available options.");
}

function resolveAwards(option, values) {
  const awards = PORTFOLIO_ITEMS.filter(({ type }) => type === "Award");
  if (["--latest", "-l"].includes(option)) {
    const latestYear = Math.max(...awards.map(({ year }) => year));
    return createPortfolioOutput(awards.filter(({ year }) => year === latestYear), `awards from ${latestYear}`);
  }
  if (["--medals", "-m"].includes(option)) {
    return createPortfolioOutput(awards.filter(({ title }) => normalizeSearch(title).includes("medal")), "medal results");
  }
  if (["--search", "-s"].includes(option)) {
    const query = normalizeSearch(values.join(" "));
    if (!query) return createOptionError(`awards ${option}`, "Add a search term after the option.");
    const matches = awards.filter((award) => normalizeSearch(`${award.title} ${award.competition} ${award.description}`).includes(query));
    return createPortfolioOutput(matches, `awards matching “${values.join(" ")}”`);
  }
  return resolvePortfolio(awards, "awards", option, values);
}

function resolveSkills(option) {
  if (!option || ["--all", "-a"].includes(option)) return createSkillsOutput(SKILLS);
  return createOptionError(`skills ${option}`, "Skills only supports --all (-a), or no option.");
}

function resolveContact(option) {
  if (!option || ["--all", "-a"].includes(option)) return createContactOutput(CONTACTS);
  return createOptionError(`contact ${option}`, "Contact only supports --all (-a), or no option.");
}

function resolveTheme(option, isReplay) {
  const requestedTheme = ["--light", "-l"].includes(option) ? THEMES.light
    : ["--dark", "-d"].includes(option) ? THEMES.dark
    : ["--strawberry", "-s"].includes(option) ? THEMES.strawberry : null;
  if (!requestedTheme) return createOptionError(`theme ${option}`, "Type theme to see the available options.");
  const theme = isReplay ? requestedTheme : setAccentTheme(requestedTheme, true);
  const accent = theme === THEMES.dark ? "purple" : theme === THEMES.strawberry ? "strawberry" : "orange";
  return `<p class="output-copy">Accent switched to <strong class="accent-${accent}">${accent}</strong>.</p>`;
}

function createOptionError(command, guidance) {
  return `<p class="error-output">The option in '${command}' is incomplete or unknown. ${guidance}</p>`;
}

function normalizeSearch(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
