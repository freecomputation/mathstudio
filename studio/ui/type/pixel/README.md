# Studio Pixel

An original screen face for Math Studio’s title strip, menus, toolbar, status display and answer keys. The hand-drawn 12-unit grid has 8-unit capitals, a 6-unit x-height and equal advances for digits. Each glyph includes a unit of tracking.

```css
@font-face {
  font-family: "Studio Pixel";
  src: url("./StudioPixel.ttf") format("truetype");
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
.studio-label {
  font: 400 24px/1.1 "Studio Pixel", sans-serif;
  font-synthesis: none;
}
```

Set the URL relative to your stylesheet. Use 24, 36 or 48 CSS pixels for crisp integer steps at 1× display density. For compact labels, try 18 pixels. Reserve larger sizes for tiny fraction glyphs, or use plain text like `3/4`. Keep long-form lesson prose in a reading face.

The 156 mapped characters include printable ASCII, curly punctuation, arithmetic signs, arrows, superscript and subscript digits, and common fractions. Keep a system fallback for other scripts and specialist notation.

Edit the scanlines in [build.py](build.py), then run `python build.py` with Python 3 and fontTools installed. This regenerates [StudioPixel.ttf](StudioPixel.ttf) beside the script. The app needs only the TTF at runtime.
