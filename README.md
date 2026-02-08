# Floor Plan Editor

A scaled floor plan editor: place furniture on a blank canvas or on your own plan image, pan/zoom, and export the layout as JSON or PNG.

Built with **React**, **Vite**, **Tailwind CSS**.

---

## Features

- **Blank canvas or plan image** — Start with an empty canvas, use the default sample plan, or **upload your own** floor plan image (PNG, JPG, WebP, etc.).
- **Scale** — Set “Plan width (ft)” so furniture matches your plan; use the object size slider to fine-tune.
- **Furniture** — Add, move, rotate, duplicate, and delete items from the sidebar (sofas, beds, desks, rugs, etc.).
- **Pan & zoom** — Drag the canvas background to pan; scroll or use the view controls to zoom.
- **Import plan** — Load a previously saved layout from a `.json` file (furniture list + positions).
- **Export plan** — Download the current layout as `floor-plan.json`.
- **Export image** — Download the canvas (plan + furniture) as `floor-plan.png`.

---

## Upload

### Upload your own floor plan

1. In the sidebar, under **Floor plan**, click **Upload your plan**.
2. Choose an image file (e.g. PNG, JPG, WebP).
3. The canvas resizes to the image size and uses it as the background.
4. Set **Plan width (ft)** in the top bar to the real width of your plan (in feet) so furniture scales correctly.

### Import a saved plan (JSON)

1. Click **Import Plan** in the top bar.
2. Select a `floor-plan.json` file (from **Export Plan**).
3. The furniture and positions are restored.

---

## Local development

```bash
npm install
npm run dev
```

Open **http://localhost:5173/floor-plan-tool/** (use the same path as production when testing).

---

## Deploy to GitHub Pages

Repo is configured for **https://adityakiwi.github.io/floor-plan-tool/**.

1. **Push code** (if not already):

   ```bash
   git push -u origin main
   ```

2. **Deploy**:

   ```bash
   npm run deploy
   ```

   This builds the app and pushes it to the `gh-pages` branch.

3. In the repo: **Settings → Pages** → Source: **Deploy from a branch** → Branch: **gh-pages** → Save.

Site URL: **https://adityakiwi.github.io/floor-plan-tool/**
