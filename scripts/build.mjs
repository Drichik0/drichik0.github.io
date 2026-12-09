import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const projects = JSON.parse(await readFile(resolve(root, 'content/projects.json'), 'utf8'));
const site = 'https://drichik0.github.io/';
const profile = 'https://github.com/Drichik0';
const linkedin = 'https://www.linkedin.com/in/paul-aldrich-pimentel/';
const email = 'pdrich24pimentel@gmail.com';
const areas = [
    { slug: 'business-analysis-quality-assurance', title: 'Case Studies & Artifacts', description: 'Project write-ups, process maps, delivery plans, and examples of how I tested requirements.' },
    { slug: 'software-development', title: 'Apps & Tools', description: 'Apps, programs, and notebooks I’ve built.' },
];
const escape = (value = '') => value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const pathOf = project => `${project.area}/${project.slug}/`;

function layout({ title, description, body, prefix = '', path = '', current = '', image }) {
    const about = prefix ? `${prefix}#about` : '#about';
    const nav = areas.map(area => `<a href="${prefix}${area.slug}/"${current === area.slug ? ' aria-current="page"' : ''}>${escape(area.title)}</a>`).join('');
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101219">
  <meta name="description" content="${escape(description)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${site}${path}">
  ${image ? `<meta property="og:image" content="${site}${image}">` : ''}
  <link rel="canonical" href="${site}${path}">
  <link rel="icon" href="${prefix}assets/images/pa.png" type="image/png">
  <link rel="stylesheet" href="${prefix}assets/site.css?v=about-home">
  <script defer src="${prefix}assets/site.js"></script>
  <script type="module" src="${prefix}assets/path-animation.js?v=manila"></script>
  <title>${escape(title)}</title>
</head>
<body>
  <canvas class="path-background" aria-hidden="true"></canvas>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="frame header-inner">
      <a class="brand" href="${prefix || './'}" aria-label="Paul Aldrich Pimentel, home">
        <span class="brand-mark" aria-hidden="true"><span class="home-icon"></span></span><span>Paul Pimentel</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" hidden>Menu<span aria-hidden="true"></span></button>
      <nav id="main-nav" aria-label="Main navigation">
        ${nav}<a href="${about}">About</a>
        <div class="profile-links"><a class="profile-link" href="${profile}">GitHub</a><a class="profile-link" href="${linkedin}">LinkedIn</a></div>
      </nav>
    </div>
  </header>
  <main id="main">${body}</main>
  <footer class="site-footer">
    <div class="frame footer-inner">
      <span>Paul Aldrich Pimentel</span>
      <div class="footer-links">
        <a href="${profile}">GitHub</a><a href="${linkedin}">LinkedIn</a>
        <a class="map-credit" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

function preview(project, prefix, eager = false) {
    if (!project.image) return '';
    const mediaLayout = project.imageLayout ?? (project.area === areas[1].slug ? 'mobile' : 'desktop');
    const media = `<div class="project-media ${escape(mediaLayout)}-media">
      <img src="${prefix}${escape(project.image)}" alt="${escape(project.imageAlt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    </div>`;
    return eager && project.imageCaption
        ? `<figure class="project-figure">${media}<figcaption>${escape(project.imageCaption)}</figcaption></figure>`
        : media;
}

function card(project, prefix, heading = 'h3') {
    const area = areas.find(candidate => candidate.slug === project.area);
    return `<article class="project-card">
      <a class="media-link" href="${prefix}${pathOf(project)}" tabindex="-1" aria-hidden="true">${preview(project, prefix)}</a>
      <div class="card-content">
        <p class="label card-label">${escape(project.cardLabel ?? area.title)}</p>
        <${heading}><a href="${prefix}${pathOf(project)}">${escape(project.title)}</a></${heading}>
        <p>${escape(project.summary)}</p>
        <ul class="tags" aria-label="Skills">${project.tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>
        <a class="text-link" href="${prefix}${pathOf(project)}">${escape(project.cardLinkLabel ?? (project.links.some(link => link.type === 'pdf') ? 'View case study' : 'View project'))}</a>
      </div>
    </article>`;
}

const home = layout({
    title: 'Paul Aldrich Pimentel | Portfolio',
    description: 'Case studies, project artifacts, and apps by Paul Aldrich Pimentel.',
    image: projects[0].image,
    body: `
  <section class="hero frame">
    <p class="label hero-label">Computer Science at UST</p>
    <h1>Paul Aldrich Pimentel</h1>
    <p class="hero-role">Business analysis and project delivery.</p>
    <p class="hero-desc">I map workflows, turn requirements into test cases, and build tools for learning.</p>
    <div class="actions">
      <a class="button primary" href="#work">Explore my work</a>
    </div>
  </section>
  <section class="frame work-section" id="work" aria-labelledby="work-title">
    <div class="section-heading">
      <h2 id="work-title">Selected work</h2>
      <div class="directory-links">${areas.map(area => `<a href="${area.slug}/">${escape(area.title)}</a>`).join('')}</div>
    </div>
    <div class="projects">${projects.map(project => card(project, '')).join('')}</div>
  </section>
  <section class="frame about" id="about" aria-labelledby="about-title">
    <h2 id="about-title">About me</h2>
    <div>
      <p>I’m a Computer Science student specializing in Data Science at the University of Santo Tomas. I worked on requirements and QA for UST ARCH. As Project Manager for ShopZada, I coordinated the warehouse build and helped the team define what the reports needed to measure.</p>
      <p>I also built BaybayinGo! to help learners practice the Baybayin script. I’m interested in business analysis roles where I can clarify requirements, work with data, and help teams verify what they deliver.</p>
      <div class="about-links"><a class="text-link" href="mailto:${email}">${email}</a><a class="text-link" href="${profile}">Find me on GitHub</a><a class="text-link" href="${linkedin}">Connect on LinkedIn</a></div>
    </div>
  </section>`,
});

async function write(path, str) {
    const output = resolve(root, path);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, str, 'utf8');
}

await write('index.html', home);
for (const area of areas) {
    const matching = projects.filter(project => project.area === area.slug);
    await write(`${area.slug}/index.html`, layout({
        title: `${area.title} | Paul Aldrich Pimentel`,
        description: area.description,
        path: `${area.slug}/`, prefix: '../', current: area.slug, image: matching[0]?.image,
        body: `<section class="frame category">
          <p class="breadcrumb"><a href="../">Portfolio</a><span aria-hidden="true">/</span><span>${escape(area.title)}</span></p>
          <h1>${escape(area.title)}</h1>
          <p class="page-description">${escape(area.description)}</p>
          <div class="projects category-projects">${matching.map(project => card(project, '../', 'h2')).join('')}</div>
        </section>`,
    }));
}

for (const project of projects) {
    const area = areas.find(candidate => candidate.slug === project.area);
    if (!area) throw new Error(`Unknown project area: ${project.area}`);
    const caseStudy = project.links.find(link => link.type === 'pdf');
    const buttons = project.links.map((link, i) => {
        const href = link.url ?? `../../${link.path}`;
        return `<a class="button ${i === 0 ? 'primary' : 'secondary'}" href="${escape(href)}">${escape(link.label)}${link.type === 'pdf' ? '<span class="button-meta">PDF</span>' : ''}</a>`;
    }).join('');
    await write(`${pathOf(project)}index.html`, layout({
        title: `${project.title} | Paul Aldrich Pimentel`,
        description: project.summary,
        path: pathOf(project), prefix: '../../', current: area.slug, image: project.image,
        body: `<article class="frame project-detail">
          <p class="breadcrumb"><a href="../../">Portfolio</a><span aria-hidden="true">/</span><a href="../">${escape(area.title)}</a></p>
          <div class="detail-heading">
            <div>
              <p class="label">${escape(project.type)}${project.period ? ` / ${escape(project.period)}` : ''}</p>
              <h1>${escape(project.title)}</h1>
              <p class="detail-subtitle">${escape(project.subtitle)}</p>
              <p class="page-description">${escape(project.summary)}</p>${buttons ? `
              <div class="actions">${buttons}</div>` : ''}
            </div>
            ${preview(project, '../../', true)}
          </div>
          <dl class="project-facts">${project.facts.map(fact => `<div><dt>${escape(fact.label)}</dt><dd>${escape(fact.value)}</dd></div>`).join('')}</dl>
          <div class="detail-sections">${project.sections.map(section => `<section><h2>${escape(section.title)}</h2><p>${escape(section.text)}</p></section>`).join('')}</div>
          ${caseStudy ? `<div class="document-box"><div><h2>${escape(caseStudy.heading)}</h2><p>${escape(caseStudy.description)}</p></div>${buttons}</div>\n          ` : ''}</article>`,
    }));
}
