# Chapter 5 deck

- Claude Slides artifact: https://claude.ai/artifact/2jigcB9oyxYYFgZjwzG8Jq
- Slug: 0e1010a2-9ee4-4300-a8f4-d534feff4e2e
- Uploaded assets (keep the ids when republishing):
  - `../tedu-logo.png` → `/_blob/4a8b6c4ac3edd39749cc64b00bf98f3b`

After each conversion, copy `out/c5_slides/svg/*.svg` to `out/c5_slides/project/ds/figs/assets/` and add the logo to `cover.html`, right after the opening `<section ...>` tag:

```html
<img src="/_blob/4a8b6c4ac3edd39749cc64b00bf98f3b" alt="TED University logo" style="position:absolute;right:128px;top:84px;width:220px;height:220px">
```

Chapter 5 has no photos. Publish the SVGs first and the deck files second, in patch mode.
