<div align="center">

<img src="assets/icons/site-icon.webp" width="112" alt="Adrian Contraș portfolio icon">

# Interactive Terminal Portfolio

### My work, presented one command at a time.

![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F56600?style=for-the-badge\&logo=javascript\&logoColor=white)
![HTML](https://img.shields.io/badge/HTML5-Semantic-F56600?style=for-the-badge\&logo=html5\&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-Responsive-F56600?style=for-the-badge\&logo=css\&logoColor=white)

**My personal portfolio, bringing together the projects, competitions, experiments and awards that have shaped my work so far.**

</div>

---

## About this portfolio

I’m Adrian, a $\color{#F56600}{\textsf{Mechatronics and Robotics student}}$ at POLITEHNICA Bucharest—at least at the time of writing this.

I enjoy turning ideas into real projects through $\color{#F56600}{\textsf{robotics}}$, $\color{#F56600}{\textsf{software development}}$, $\color{#F56600}{\textsf{CAD}}$ and $\color{#F56600}{\textsf{creative marketing}}$—from the first rough concept to something people can actually use.

This website is where I collect that work. It includes my $\color{#F56600}{\textsf{personal projects}}$, competition entries, technical experiments, awards, documentation and other parts of my journey.

Rather than using a traditional portfolio layout, I built the site around a $\color{#F56600}{\textsf{PowerShell-inspired terminal}}$. Visitors can explore everything by entering commands, selecting suggested options and filtering the content they want to see.

The entire website is made with $\color{#F56600}{\textsf{vanilla HTML, CSS and JavaScript}}$, without frameworks or build tools.

Interactive Collada previews use a small, locally vendored Three.js viewer so the FLL models remain self-hosted and require no external account or runtime CDN.

## Exploring the site

The terminal provides access to:

* $\color{#F56600}{\textsf{Projects}}$ from robotics, software, CAD and other fields.
* $\color{#F56600}{\textsf{Awards}}$ from competitions throughout the years.
* $\color{#F56600}{\textsf{Skills}}$ developed through practical work and team experience.
* $\color{#F56600}{\textsf{Certificates}}$ and a concise on-site CV.
* $\color{#F56600}{\textsf{Project galleries}}$ with screenshots, renders, videos and presentations.
* $\color{#F56600}{\textsf{Interactive 3D previews}}$ for supported CAD projects.
* $\color{#F56600}{\textsf{Documentation and files}}$ connected to each project.
* $\color{#F56600}{\textsf{Contact information}}$ and links to my other profiles.

Projects and awards can be filtered by year, category, competition and keywords. The website also remembers terminal history, progress and interface preferences locally.

*There may be a few extra commands listed under `help -h`.*

## Commands

```text
help
about
projects
awards
skills
certificates
cv
contact
theme
clear
```

Commands can also be combined with filters:

```text
projects --latest
projects --year 2026
projects --category software
projects --competition infoeducatie
awards --medals
skills --all
contact --all
```

Use `↑` and `↓` to navigate recent commands.

### Updating the CV

Replace `assets/adrian-contras-cv.pdf` with a single portrait A4 page. Run `python scripts/update-cv.py` with PyMuPDF and Pillow installed, then publish the PDF and its generated WebP preview together.

## The work

The portfolio contains $\color{#F56600}{\textsf{fully developed and documented projects}}$ from different parts of my journey: applications created for InfoEducație that went on to win national awards, robotics systems designed for FTC teams and other side projects I built simply because I thought they would be cool or useful.

Depending on the project, its entry may include $\color{#F56600}{\textsf{source code}}$, $\color{#F56600}{\textsf{documentation}}$, $\color{#F56600}{\textsf{presentations}}$, $\color{#F56600}{\textsf{videos}}$, $\color{#F56600}{\textsf{CAD files}}$, screenshots and downloadable resources.

---

<div align="center">

### Explore everything at [adriancontras.dev](https://adriancontras.dev)

Designed and built by [Adrian Contraș](https://github.com/adisimaimulte1).

</div>
