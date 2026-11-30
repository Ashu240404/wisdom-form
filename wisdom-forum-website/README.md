# WISDOM FORUM — Website

Global Knowledge Collection Hub. Static multi-page site with a 3D Earth homepage (Three.js r128, bundled).

## Run in VS Code
1. Open this folder in VS Code (File → Open Folder).
2. Install the **Live Server** extension (by Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.

Opening `index.html` by double-clicking will NOT show the 3D Earth — browsers block textures on `file://`. Always use a local server.
Alternative (terminal, inside this folder): `python -m http.server 8000` then open http://localhost:8000

## Files
| File | What it is |
|---|---|
| `index.html` | Homepage (loader, 3D Earth, vision, mosaic, 3D service scenes, satellite, events, journey, partners) |
| `about.html` … `contact.html`, `faq.html` | Inner pages (18 pages total incl. legal, verify, admin) |
| `site.css` | All styles (theme colours are at the top in `:root`) |
| `site.js` | Shared script: menu, text-scramble, forms, ID cards + QR, verify, admin dashboard |
| `home.js` | Homepage 3D scenes and scroll animations |
| `three.min.js` | Three.js r128 |
| `earth.jpg`, `lights.jpg`, `clouds.png` | Earth textures (generated from Natural Earth data) |
| `j1.jpg` … `j7.jpg` | Journey demo images — replace with real photos (same file names, 16:10) |
| `tools/build.py` | Regenerates all HTML pages (edit content here, then `python tools/build.py`) |

## Important: forms and database
Forms, member ID cards, event listings, knowledge hub, gallery and the admin dashboard use the **Claude artifact database**, which only exists when the site runs on claude.ai.
Run locally, the pages and 3D work fully, but forms show "Online submission is not available in this view".
To go live on your own domain, connect a backend (e.g. Firebase / Supabase): replace the `backend()` function in `site.js` with your database client — the rest of the code uses only `doc().get/set/update`, `collection().add/onSnapshot`.

Also update `SITE_URL` at the top of `site.js` to your domain so ID-card QR codes point to `https://yourdomain/verify.html#ID`.
