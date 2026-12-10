# Images in a web pal

Generic image SEO (alt text quality, weights, sitemap) lives in the playbook and checklist — see checklist G1.21 / G4.10. This file keeps only the PalBuilder-specific facts.

## Paths and absolute URLs

- In page markup use the relative path: `<img src="../Images/hero.jpg"/>`. The server rewrites it to `nx-ref/Images/hero.jpg`.
- In `og:image` and any JSON-LD `image`/`logo`, write the full absolute URL: `https://YOUR-DOMAIN/nx-ref/Images/hero.jpg` (SKILL.md trap 1). Social scrapers fetch from their own servers where relative paths do not resolve.
- File names: lowercase, hyphenated, descriptive (`red-running-shoe.jpg`).

## Formats — the .webp trap

- **Do not ship `.webp`** — PalBuilder serves it with the wrong content-type (SKILL.md trap 5). Compress JPG instead; q50 is an acceptable quality floor for photographic hero art.
- Ship JPG for photos/painted art, PNG for graphics that need transparency or hard edges.

## Audit checks

- Every `<img>` needs `alt` (audit warning `imgAlt`) and real pixel `width`/`height` (audit warning `imgDimensions`) so the browser reserves space.
- Hero / LCP image: `<img fetchpriority="high">` in the initial HTML, **no** `loading="lazy"` (full pattern: `loading-speed.md`). Below-the-fold images: `loading="lazy"`.
- `pal_seo_audit` reports no `imgAlt`, `imgDimensions`, or `webpImage` warnings before shipping.
