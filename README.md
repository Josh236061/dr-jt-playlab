# Dr. JT Playlab

The public site is served from `main` → `/docs` with GitHub Pages.

## Adding a project

1. For a browser build, put the files under `docs/projects/your-project/` with `index.html` as the entry point. Use relative paths for scripts, models and media. You can drag a folder into GitHub using **Add file → Upload files** from [the projects folder](https://github.com/Josh236061/dr-jt-playlab/tree/main/docs/projects).
2. Edit [docs/catalog.json](https://github.com/Josh236061/dr-jt-playlab/edit/main/docs/catalog.json). Copy an entry and give it a unique lowercase, hyphenated ID. Set the title, category, description, mode, and URL. Optional fields are `cover` and `source`, for an image and a public source link.
3. Commit or merge to `main`. Pages rebuilds after changes to the publishing source. Verify the catalog card and launch URL on the live site.

Categories are Games, Technology, Applications, I.T., A.I., 2D Designs, 3D Designs, 4D Designs and Cinematic.

Use `"mode": "embed"` for browser games and compatible demos. The in-site player uses a sandbox. Projects that require their own origin, storage, account access, or prohibit framing should use `"mode": "link"`. For backend apps and AI projects, deploy the service separately and use its public HTTPS URL. Keep secrets and unpublished material out of public builds. Large cinematic files can live on a media host. Spatial or 4D projects that require specialized hardware can link to their supported experience.

When we build a new project in this ChatGPT project, it can be added through the same workflow once it is approved for public release. Drafts are not indexed automatically.

## Membership

The first release is a free showcase. A future paid version should use a commercial host with authenticated, server-enforced access and a hosted subscription checkout. Keep protected assets behind those access checks. GitHub Pages can remain the free portfolio where appropriate. See [GitHub Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
