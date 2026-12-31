import { PREVIEWS } from "../data/previews.js";
import { getPromptHtml } from "../terminal/shells.js";
import { getProjectGallery } from "../data/galleries.js";

const CAD_RESOURCE_ORDER = Object.freeze({ preview: 0, instructions: 1, download: 2 });

const FEATURED_PROJECTS = Object.freeze({
  "sideswipe-v3": "11 kg · ~0.3 s triple-ball cycle · competition robot",
  "unilearn": "3rd Place & Gold Medal · InfoEducație 2026",
  "a-shell": "Native Windows · reversible customization environment",
  "pythfinder": "2nd Place & Gold Medal · InfoEducație 2024"
});

const PROJECT_GROUPS = Object.freeze([
  { id: "ftc", title: "FTC CAD & Robotics", description: "Competition robots and standalone mechanical designs from the FTC CAD archive.", matches: ({ competition }) => competition === "FTC" },
  { id: "fll", title: "FLL Robotics & Design", description: "FLL robot platforms, motion planning, and team identity work.", matches: ({ competition }) => competition === "FLL" },
  { id: "infoeducatie", title: "InfoEducație Projects", description: "Award-winning software products built for national competition.", matches: ({ competition }) => competition === "InfoEducație" },
  { id: "independent", title: "Independent Projects", description: "Personal software, machines, and experiments developed outside competitions.", matches: () => true }
]);

export function createCommandEntry(rawCommand, outputHtml, shell) {
  const entry = document.createElement("section");
  entry.className = "history-entry";

  const commandLine = document.createElement("p");
  commandLine.className = "history-entry__command";
  commandLine.innerHTML = getPromptHtml(shell);
  const commandText = document.createElement("span");
  commandText.textContent = rawCommand;
  commandLine.append(commandText);

  const output = document.createElement("div");
  output.className = "history-entry__output";
  output.innerHTML = outputHtml;
  entry.append(commandLine, output);
  return { entry, output };
}

export function createHelpOutput(commands) {
  return `<p class="help-intro">Choose a command below to place it in the prompt, then press <strong>Enter</strong> to run it. Some commands prefer to remain <strong>--hidden</strong>.</p>
    <ul class="command-list">${commands.map(({ name, description }) => `
      <li><button class="command-button" type="button" data-command="${name}"><span class="command-button__name">${name}</span><span class="command-button__description">${description}</span></button></li>`).join("")}
    </ul>`;
}

export function createHiddenHelpOutput(commands) {
  return `<p class="help-intro">Hidden command reference:</p>
    <ul class="command-list">${commands.map(({ command, label, description }) => `
      <li><button class="command-button" type="button" data-command="${command}"><span class="command-button__name">${label}</span><span class="command-button__description">${description}</span></button></li>`).join("")}
    </ul>`;
}

export function createAboutOutput() {
  const age = getAge(new Date(2007, 8, 21));
  const ageArticle = getAgeArticle(age);
  return `<div class="output-copy">
    <h1 class="about-greeting">Hi!</h1>
    <p>I’m <strong class="accent">Adrian</strong>, ${ageArticle} <strong class="accent">${age}</strong> y.o. Mechatronics and Robotics student at <strong class="accent">POLITEHNICA</strong> Bucharest.</p>
    <p>I enjoy building ambitious <strong class="accent">projects</strong> that combine <strong class="accent">robotics</strong>, <strong class="accent">software</strong>, and creative <strong class="accent">marketing</strong>, taking each idea from an early concept to something people can actually use.</p>
    <p>This site is my <strong class="accent">portfolio</strong>, where I document the <strong class="accent">projects</strong>, competitions, experiments, and <strong class="accent">awards</strong> that have shaped my journey and the way I create.</p>
  </div>`;
}

export function createContactOutput(contacts) {
  if (!contacts.length) return `<p class="empty-output">No matching contact methods were found.</p>`;
  return `<ul class="contact-list">${contacts.map(({ label, value, href }) => `
    <li class="contact-item">
      <span class="contact-item__label">${label}</span>
      ${href
        ? `<a class="contact-item__value" href="${href}"${href.startsWith("http") ? ' target="_blank" rel="noreferrer"' : ""}>${value}</a>`
        : `<span class="contact-item__value">${value}</span>`}
    </li>`).join("")}
  </ul>`;
}

export function createSkillsOutput(skills) {
  if (!skills.length) return `<p class="empty-output">No matching skill category was found.</p>`;
  return `<div class="skill-list">${skills.map(({ title, summary, details }) => `
    <article class="skill-card">
      <h2 class="skill-card__title">${title}</h2>
      <p class="skill-card__summary">${summary}</p>
      <p class="skill-card__details">${details}</p>
    </article>`).join("")}
  </div>`;
}

export function createCvOutput() {
  const cv = "assets/adrian-contras-cv";
  return `<div class="cv-preview">
    <p class="cv-preview__intro">This document is the best possible <strong class="accent">summary</strong> for my hudge portfolio site:</p>
    <a class="cv-preview__page" href="${cv}.pdf" target="_blank" rel="noreferrer">
      <img src="${cv}.webp" width="1640" height="2123" alt="Open Adrian Contraș’s CV as a PDF in a new tab" decoding="async">
    </a>
    <div class="cv-preview__links">
      <a href="${cv}.pdf" target="_blank" rel="noreferrer">Open in new tab ↗</a>
      <a href="${cv}.pdf" download>Download PDF ↓</a>
    </div>
  </div>`;
}

export function createCertificatesOutput(items) {
  const certificates = items.filter(({ type }) => type === "Certificate")
    .sort((a, b) => b.issued.localeCompare(a.issued) || (b.priority ?? 0) - (a.priority ?? 0));
  if (!certificates.length) return `<p class="empty-output">No certificates have been added yet.</p>`;

  const groups = new Map();
  for (const certificate of certificates) {
    const key = certificate.collection ?? certificate.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(certificate);
  }

  return `<ul class="certificate-list">${[...groups.values()].map((group) =>
    group[0].collection ? createCertificateCollection(group) : createCertificateTicket(group[0])
  ).join("")}</ul>`;
}

function createCertificateCollection(certificates) {
  const { collection, competition } = certificates[0];
  const previews = certificates.slice(0, 2);
  const firstDate = new Date(certificates.at(-1).issued);
  const lastDate = new Date(certificates[0].issued);
  const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
  const dateRange = dateFormatter.formatRange(firstDate, lastDate);
  return `<li class="certificate-entry">
    <div class="certificate-collection">
      <div class="certificate-collection__heading">
        <button type="button" class="certificate-collection__stack" aria-label="${collection} certificates" aria-expanded="false">
          ${previews.map(({ documents: [preview] }) => `<img src="${preview.src}" width="${preview.width ?? 1489}" height="${preview.height ?? 2105}" alt="" loading="lazy" decoding="async">`).join("")}
        </button>
        <span class="certificate-ticket__body">
          <span class="certificate-ticket__issuer">${competition}</span>
          <strong>${collection} (${certificates.length})</strong>
          <span class="certificate-collection__date">${dateRange}</span>
        </span>
        <span class="certificate-ticket__action">
          <button type="button" class="certificate-collection__control" aria-expanded="false">
            <span class="certificate-collection__expand">View certificates ↗</span>
            <span class="certificate-collection__collapse">Hide certificates ↗</span>
          </button>
        </span>
      </div>
      <div class="certificate-collection__content" hidden>
        <ul class="certificate-collection__list">${certificates.map(createCertificateTicket).join("")}</ul>
      </div>
    </div>
  </li>`;
}

function createCertificateTicket({ id, title, competition, issued, documents }) {
  const url = `award.html?award=${encodeURIComponent(id)}`;
  const preview = documents[0];
  const width = preview.width ?? 1489;
  const height = preview.height ?? 2105;
  return `<li class="certificate-entry certificate-ticket">
      <a href="${url}" target="_blank" rel="noreferrer">
        <img src="${preview.src}" width="${width}" height="${height}" alt="View ${title} certificate" loading="lazy" decoding="async">
      </a>
      <span class="certificate-ticket__body">
        <span class="certificate-ticket__issuer">${competition}</span>
        <strong>${title}</strong>
        <time datetime="${issued}">${new Date(issued).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}</time>
      </span>
      <span class="certificate-ticket__action">
        <a href="${url}" target="_blank" rel="noreferrer" aria-label="View certificate for ${title}">View certificate ↗</a>
      </span>
    </li>`;
}

export function createOptionsOutput(command, options) {
  return `<p class="help-intro">Choose an option for <strong class="accent">${command}</strong>:</p>
    <ul class="command-list option-list">${options.map(({ flag, alias, description }) => `
      <li><button class="command-button" type="button" data-command="${command} ${flag}"><span class="command-button__name">${flag}${alias ? ` / ${alias}` : ""}</span><span class="command-button__description">${description}</span></button></li>`).join("")}
    </ul>`;
}

export function createPortfolioOutput(items, label) {
  if (!items.length) return `<p class="empty-output">No ${label} have been added yet.</p>`;
  const groups = items.reduce((result, item) => {
    result[item.year] ??= [];
    result[item.year].push(item);
    return result;
  }, {});

  return `<div class="work-groups">${Object.keys(groups).sort((a, b) => b - a).map((year) => {
    const awards = groups[year];
    const summary = [...new Set(awards.map(({ competition }) => competition))].join(" · ");

    return `<details class="year-group">
      <summary class="year-group__heading">
        <strong class="year-group__year">${year}</strong>
        <span class="year-group__description">${summary}</span>
        <span class="year-group__count">${awards.length} ${awards.length === 1 ? "award" : "awards"}</span>
      </summary>
      <div class="year-group__entries">${awards.map((item) => `
        <article class="work-card">
          <p class="work-card__competition">${item.competition}</p>
          <div><h3 class="work-card__title">${item.title}</h3><p class="work-card__description">${item.description}</p></div>
          <div class="work-card__badges">
            ${item.documents?.length ? `<a class="project-card__status project-card__gallery-button work-card__diploma-button" href="award.html?award=${encodeURIComponent(item.id)}" target="_blank" rel="noreferrer">Diploma ↗</a>` : ""}
          </div>
        </article>`).join("")}</div>
    </details>`;
  }).join("")}</div>`;
}

export function createProjectsOutput(projects, label = "projects", { showFeatured = false } = {}) {
  if (!projects.length) return `<p class="empty-output">No ${label} were found.</p>`;
  const orderedProjects = [...projects].sort((first, second) => second.year - first.year
    || (second.timelineOrder ?? 0) - (first.timelineOrder ?? 0));
  const featuredProjects = showFeatured
    ? orderedProjects.filter(({ id }) => FEATURED_PROJECTS[id]).slice(0, 4)
    : [];
  const featuredOutput = featuredProjects.length > 1 ? `
    <section class="featured-projects" aria-label="Selected work">
      <div class="featured-projects__heading">
        <p class="featured-projects__eyebrow">Selected work</p>
      </div>
      <div class="featured-projects__grid">
        ${featuredProjects.map((project) => `<button type="button" class="featured-project" data-project="${project.id}">
          <span class="featured-project__meta">${project.year} · ${project.competition}</span>
          <strong>${project.title}</strong>
          <span>${FEATURED_PROJECTS[project.id]}</span>
        </button>`).join("")}
      </div>
    </section>` : "";

  const collections = PROJECT_GROUPS.map((group) => ({ ...group, projects: [] }));
  for (const project of orderedProjects) {
    collections.find((group) => group.matches(project)).projects.push(project);
  }
  const groupedProjects = collections.filter((group) => group.projects.length);

  return `${featuredOutput}<div class="project-collections">${groupedProjects.map((group, groupIndex) => `
    <details class="project-collection">
      <summary class="project-collection__heading" tabindex="-1">
        <span class="project-collection__index" aria-hidden="true">${String(groupIndex + 1).padStart(2, "0")}</span>
        <span><strong>${group.title}</strong><span class="project-collection__description">${group.description}</span></span>
        <span class="project-collection__count">${group.projects.length} ${group.projects.length === 1 ? "project" : "projects"}</span>
      </summary>
      <div class="project-list">${group.projects.map((project) => createProjectCard(project)).join("")}</div>
    </details>`).join("")}</div>`;
}

function createProjectCard(project) {
  return `<article class="project-card${FEATURED_PROJECTS[project.id] ? " project-card--featured" : ""}" data-project-id="${project.id}" tabindex="-1">
      <header class="project-card__header">
        <div><p class="project-card__meta">${project.year} · ${project.competition} · ${project.categories.join(" · ")}</p><h2 class="project-card__title">${project.title}</h2></div>
        <div class="project-card__badges">
          ${getProjectGallery(project) ? `<a class="project-card__status project-card__gallery-button" href="gallery.html?project=${encodeURIComponent(project.id)}" target="_blank" rel="noreferrer">Gallery ↗</a>` : ""}
          ${FEATURED_PROJECTS[project.id] ? `<span class="project-card__status project-card__featured-badge">Featured</span>` : `<span class="project-card__status">Project</span>`}
        </div>
      </header>
      <p class="project-card__summary">${project.summary}</p>
      ${FEATURED_PROJECTS[project.id] ? `<p class="project-card__outcome">${FEATURED_PROJECTS[project.id]}</p>` : ""}
      <ul class="project-card__details">${project.details.map((detail) => `<li>${detail}</li>`).join("")}</ul>
      ${project.campaign ? `<aside class="project-campaign">
        <p class="project-campaign__label">Campaign case study</p>
        <h3>${project.campaign.title}</h3>
        <p>${project.campaign.summary}</p>
        <ul>${project.campaign.details.map((detail) => `<li>${detail}</li>`).join("")}</ul>
      </aside>` : ""}
      ${project.media.length ? `<div class="project-gallery project-gallery--${project.galleryMode || "square-static"}${project.galleryModifier ? ` project-gallery--${project.galleryModifier}` : ""}">${project.media.map((source, index) => {
        const preview = PREVIEWS[source];
        const dimensions = preview?.width && preview?.height ? ` width="${preview.width}" height="${preview.height}"` : "";
        return `<a href="${source}" target="_blank" rel="noreferrer"><img src="${preview?.src || source}"${dimensions} alt="${project.title} project image ${index + 1}" loading="lazy" decoding="async"></a>`;
      }).join("")}</div>` : ""}
      <div class="project-card__footer">
        <ul class="project-tags">${project.tags.map((tag) => `<li>${tag}</li>`).join("")}</ul>
        ${createProjectResources(project)}
      </div>
    </article>`;
}

function createProjectResources({ links = [], archives = [], categories = [] }) {
  const orderedLinks = categories.includes("CAD")
    ? [...links].sort((first, second) => (CAD_RESOURCE_ORDER[first.resourceType] ?? 3) - (CAD_RESOURCE_ORDER[second.resourceType] ?? 3))
    : links;
  const externalLinks = orderedLinks.map(({ label, href, download = false }) => createResourceLink(label, href, download));
  const archiveLinks = archives.map(({ label, href, download = true }) => createResourceLink(label, href, download));
  return `<div class="project-links">${[...externalLinks, ...archiveLinks].join("")}</div>`;
}

function createResourceLink(label, href, download) {
  const attributes = download ? " download" : ' target="_blank" rel="noreferrer"';
  return `<a href="${href}"${attributes}>${label} ${download ? "↓" : "↗"}</a>`;
}

export function createErrorOutput(command, helpCommand = "help") {
  const escapedHelpCommand = escapeHtml(helpCommand);
  return `<p class="error-output">The term '${escapeHtml(command)}' is not recognized as a portfolio command. Type <button class="command-button__name inline-command" type="button" data-command="${escapedHelpCommand}">${escapedHelpCommand}</button> to see the available commands.</p>`;
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
}

function getAge(birthDate, currentDate = new Date()) {
  let age = currentDate.getFullYear() - birthDate.getFullYear();
  const birthdayHasPassed = currentDate.getMonth() > birthDate.getMonth()
    || (currentDate.getMonth() === birthDate.getMonth() && currentDate.getDate() >= birthDate.getDate());
  if (!birthdayHasPassed) age -= 1;
  return age;
}

function getAgeArticle(age) {
  const usesAn = age === 8 || age === 11 || age === 18 || (age >= 80 && age < 90);
  return usesAn ? "an" : "a";
}
