# Paul Aldrich Pimentel’s portfolio

This is a static HTML, CSS, and JavaScript site for GitHub Pages. The site builds with the Node.js standard library.

## Add a project

1. Add a record to `content/projects.json`. Use `business-analysis-quality-assurance` or `software-development` for `area` and pick a unique, lowercase `slug`.
2. Add a cover image to `assets/images/` and any shareable files to `assets/documents/`. Add descriptive alt text. Follow an existing project record for the sections and links.
3. Run `node scripts/build.mjs` from the repository root. It updates the homepage, both category indexes, and each project page.
4. Review the changes and commit both the source and generated pages. GitHub Pages publishes from the root of `main`.

To preview locally, run `python -m http.server 8080` in the repository and open `http://localhost:8080/`. Edit shared styles in `assets/site.css` and interactions in `assets/site.js`.

Space Grotesk is distributed under the SIL Open Font License in `assets/fonts/`.

The background animation uses a simplified extract of Manila-area roads in `assets/manila-roads.json`. The map data is © OpenStreetMap contributors and is distributed under the [Open Database License](https://www.openstreetmap.org/copyright). The extract includes its source date and bounding box.
