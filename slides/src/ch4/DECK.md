# Chapter 4 deck

- Claude Slides artifact: https://claude.ai/artifact/XQkw434TSg48tqj7TF5uus
- Slug: f643572c-d2d8-4a33-b451-7eab63b3e98a
- Uploaded assets (keep the ids when republishing):
  - `../tedu-logo.png` → `/_blob/f84c8538acc9734c957e2dde7b90e41a`

After each conversion, copy `out/c4_slides/svg/*.svg` to `out/c4_slides/project/ds/figs/assets/` and add the logo to `cover.html`:

```html
<img src="/_blob/f84c8538acc9734c957e2dde7b90e41a" alt="TED University logo" style="position:absolute;right:128px;top:84px;width:220px;height:220px">
```

Chapter 4 has no photos. Publish the SVGs first and the deck files second, in patch mode.
