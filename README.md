# ThreeJSGlassGarden

**Live demo:** https://glassgarden.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A garden of sunlit leaves seen through cast wired glass, rendered live with three.js.

ThreeJSGlassGarden is a single-page WebGL piece. A three.js scene of swaying leaves is drawn off-screen, then a custom glass shader bends, frosts and lights it like a pane of textured wired glass. It is for anyone who wants to see what a screen-space glass effect looks like in a browser.

## Overview

The idea came from a short clip of three.js glass that looked like a real window: frosted, pebbled cast glass with a wire mesh inside, a bright light behind and blurred green leaves beyond. GlassGarden rebuilds that look from scratch in one HTML file with no build step.

## Screenshots

![ThreeJSGlassGarden screenshot 1](screenshots/screenshot-1.jpg)

![ThreeJSGlassGarden screenshot 2](screenshots/screenshot-2.jpg)

![ThreeJSGlassGarden screenshot 3](screenshots/screenshot-3.jpg)

![ThreeJSGlassGarden screenshot 4](screenshots/screenshot-4.jpg)

![ThreeJSGlassGarden screenshot 5](screenshots/screenshot-5.jpg)

## Features

- A three.js scene of 900 instanced leaves that sway in a slow, gusting wind.
- A real photographed garden beyond the leaves, with a pond, a pavilion and trees, and the sun high on the left so the leaves are backlit.
- A custom GLSL glass pass: surface relief, refraction, frosted blur, specular glints and a soft glow.
- A light that follows the pointer, with slight camera parallax; it drifts on its own after 4 seconds without input.
- Three glass patterns: **Pebbled**, **Reeded** and **Frosted**.
- A **Mesh** toggle for the wire grid set inside the glass.
- Reduced-motion support: with `prefers-reduced-motion`, the leaves and the light stop moving.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server, then move the pointer over it. The page fetches its HDR and garden photo from the `textures/` folder, so opening `index.html` straight from disk does not work:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSGlassGarden.git
cd ThreeJSGlassGarden
python3 -m http.server 8080
# open http://localhost:8080
```

Requirements: a current browser with WebGL and an internet connection. three.js and the fonts load from a CDN.

## How It Works

1. **Garden pass.** A `PerspectiveCamera` renders the leaves (`InstancedMesh` with `MeshStandardMaterial`) into a half-resolution `WebGLRenderTarget`. A 360° HDR photo of a sunny garden (Poly Haven "Chinese Garden") lights them, and a 4k photo of the same place is the background. Both are turned by `VIEW_YAW` so the pavilion is ahead and the sun is top-left. The HDR is stored as base64 text in `textures/` and decoded by `RGBELoader` from a blob. One directional light comes from the photo's sun.
2. **Glass pass.** A full-screen `ShaderMaterial` reads that target. For each pixel it:
   - builds a height field for the chosen pattern (Voronoi dimples, sine reeds or value noise) and derives a surface normal;
   - offsets the lookup along the normal to fake refraction;
   - averages 16 golden-angle taps for the frosted blur;
   - adds a specular glint and a soft glow from the pointer light;
   - draws the wire grid, bent less than the surface because it sits inside the glass;
   - finishes with a vignette and light film grain.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- `RGBELoader`
- GLSL (WebGL 2)
- HTML and CSS, no framework and no build step
- Fonts: Schibsted Grotesk and JetBrains Mono from Google Fonts
- HDRI from [Poly Haven](https://polyhaven.com/a/chinese_garden) (CC0): `chinese_garden` at 1k as `textures/chinese_garden_1k.hdr.b64.txt`, and its 4k JPG as `textures/chinese_garden_4k.jpg`

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://glassgarden.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-right corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `glassgarden`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE). The `chinese_garden` HDRI and photo in `textures/` come from Poly Haven and are CC0. three.js is MIT.

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
