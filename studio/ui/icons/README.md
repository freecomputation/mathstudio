# Math Studio toolbar icons

These 28 standalone SVGs share a transparent 40 × 40 grid and a one-pixel ink contour. Each named group holds the visible pixels for one part of the icon. Change a path’s fill to recolor that detail. The icons use no fonts, external resources, scripts or embedded images.

Use 40 CSS pixels for a toolbar and 80 for a large menu. At smaller sizes keep the same width and height. Give icon-only buttons an accessible name. When the label is already visible, leave the image’s alt text empty.

```html
<button type="button">
  <img src="ui/icons/book.svg" width="40" height="40" alt="">
  Lessons
</button>
```

| Where | Icon filenames without the .svg extension |
| --- | --- |
| Window and navigation | abacus, home, back, next, play, map, close, exit |
| Learning tools | book, hint, calculator, pencil, graph, keyboard, shelf |
| Sound and preferences | sound, muted, settings, info, help |
| Profile and results | student, check, retry, star, trophy, medal |
| Files | save, print |

Use sound and muted to show the current state of a single audio control. Describe its action in the button label. Keep the button’s focus ring and pressed state in the interface so the icon can stay sharp.
