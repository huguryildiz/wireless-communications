# Chapter 6 deck

- Claude Slides artifact: https://claude.ai/artifact/91HghxmnKVvirY9iwYxWE2
- Slug: 40d3643a-ea83-4631-8cf5-3d4e70a79c8f
- Uploaded assets (keep the ids when republishing):
  - `../tedu-logo.png` → `/_blob/0ecc9af08777956a3a8ea2548d1e86aa`

After each conversion, copy `out/c6_slides/svg/*.svg` to `out/c6_slides/project/ds/figs/assets/` and add the logo to `cover.html`, right after the opening `<section ...>` tag:

```html
<img src="/_blob/0ecc9af08777956a3a8ea2548d1e86aa" alt="TED University logo" style="position:absolute;right:128px;top:84px;width:220px;height:220px">
```

Chapter 6 has no photos. Publish the SVGs first and the deck files second, in patch mode.
