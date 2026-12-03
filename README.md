# dungeon-master-tool.com

The official website for **Dungeon Master Tool** — a portable, offline-first tabletop RPG companion built with Flutter. Live at **[https://dungeon-master-tool.com](https://dungeon-master-tool.com)**.

This repository only hosts the site. The app itself (Flutter source, builds, releases) lives in the **[dungeon-master-tool](https://github.com/elymsyr/dungeon-master-tool)** repository.

## Structure

| Path | What |
|---|---|
| `index.html` | Landing page (single page, HTML + CSS + one script, no build step) |
| `style.css` | Styles, including the self-hosted `@font-face` rules; shared with `privacy/` and `account-deletion/` |
| `home.css` | Styles for the landing page only, loaded after `style.css` |
| `scene.css` | The table scenes: the promo recordings staged on a laptop, a projector on the wall, and a phone |
| `site.js` | Menu, version badge and download links, download tabs, gallery lightbox, scene videos |
| `fonts/` | Marcellus, Lora and Caveat, latin subsets (SIL Open Font License, `OFL-*.txt`) |
| `media/` | Screenshots (with `-960` copies for small screens), logo and assets |
| `media/art/` | Art for the SRD, pack and world cards; the SRD and pack card art is AI-generated and the Aegis art (hero and world card) partly AI-assisted, all made for Dungeon Master Tool |
| `media/video/` | The promo clips: the DM and player reels (same cuts, played in step), 3D dice, phone; WebP posters |
| `confirm/`, `reset/` | Email confirmation and password reset pages |
| `robots.txt`, `sitemap.xml` | For search engines: the home page and the privacy page |

## Run locally

Serve the folder with a static server that supports range requests, so the scene chapters can jump in the videos:

```bash
npx serve .
```

Open the address it prints. `python -m http.server` also serves the site, but it ignores range requests, so clicking a chapter restarts the videos.

## Deploy

Push to `main` — GitHub Pages serves the repository automatically. Download links and the version badge are resolved at runtime from the [GitHub releases API](https://docs.github.com/rest/releases/releases) of `dungeon-master-tool`, so they always point at the latest build; until the API answers, the buttons link to the latest release page.

## License

Site content © Dungeon Master Tool — [CC BY-NC 4.0](https://github.com/elymsyr/dungeon-master-tool/blob/main/LICENSE). Fonts under the SIL Open Font License 1.1 (see `fonts/`); icons from [Lucide](https://lucide.dev) (ISC).
