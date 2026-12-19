# Chapter 3 deck

- Claude Slides artifact: https://claude.ai/artifact/LSMffymT7ws4WqnsJwmw9X
- Slug: 9d67f712-f1d0-49f0-970a-679c729aa666
- Uploaded assets (keep the ids when republishing):
  - `../tedu-logo.png` → `/_blob/9fb94b0590d8b206c515a4aab025b7fe`

After each conversion, copy `out/c3_slides/svg/*.svg` to `out/c3_slides/project/ds/figs/assets/` and add the logo to `cover.html`:

```html
<img src="/_blob/9fb94b0590d8b206c515a4aab025b7fe" alt="TED University logo" style="position:absolute;right:128px;top:84px;width:220px;height:220px">
```

Chapter 3 has no photos. Publish the SVGs first and the deck files second, in patch mode, in two calls (one call with all 100 files failed once with a connection reset).
