# eGlance living glass home

Home page prototype for eGlance, an ecommerce services team. One piece of glass runs through the page and turns raw product data into finished listings.

Plain HTML, CSS and WebGL2. No build step and no dependencies.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Any static host can serve the folder as it is.

## Files

- `index.html`: the page and its words
- `style.css`: layout for phone, tablet and laptop
- `app.js`: the glass, the scenes and the scroll
- `img/`: the product pictures
- `fonts/`: Mona Sans and Spline Sans Mono, cut down to the characters used (SIL Open Font License)
- `poster-l.webp`, `poster-p.webp`: a still opening picture for browsers without WebGL2
- `vercel.json`: long caching for pictures and fonts

The loader is in `index.html`. It stays up until the pictures, drawing programs and first frames are ready, then its lens becomes the glass in the opening scene.

Add `#fps` to the address to see the live frame rate.

The products, campaign figures and work shown in the scenes are samples, for illustration.
