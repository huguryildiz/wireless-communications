# Chapter 2 deck

- Claude Slides artifact: https://claude.ai/artifact/QgnmafHbk4kPZhFifvCnfZ
- Slug: bfd066f1-de0b-4f7b-98dc-d647b2c61d18
- Uploaded assets (keep the ids when republishing):
  - `../tedu-logo.png` → `/_blob/4c77c386ce441cff637049cad9548b64`

After each conversion, copy `out/c2_slides/svg/*.svg` to `out/c2_slides/project/ds/figs/assets/` and add the logo to `cover.html`:

```html
<img src="/_blob/4c77c386ce441cff637049cad9548b64" alt="TED University logo" style="position:absolute;right:128px;top:84px;width:220px;height:220px">
```

Chapter 2 has no photos. Publish the SVGs first and the deck files second, in patch mode.
