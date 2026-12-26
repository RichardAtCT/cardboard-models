# Cardboard models

A small website of cardboard models for children to build. Pick a model, choose a size, print the A4 template, cut it out and put it together.

There are three kinds:

- **Glue in layers:** 3D shapes made from a pile of numbered pieces. Each piece shows where the next one goes.
- **Slide together:** two or three pieces with slots.
- **Flat shapes:** cut-outs to paint, hang up or build with.

There are also two ways to make your own:

- **Draw your own:** a finger drawing becomes a layered model.
- **Names and numbers:** typed letters become chunky cut-outs.

Drawings and names stay in the browser. They are never sent anywhere.

No accounts, no tracking and nothing to install. It is a plain static site: open `index.html` through any web server.

## Printing

Print on A4 at 100% ("Actual size"). The line at the top of each page should measure 10 cm.

## Changing the models

| File | What it does |
| --- | --- |
| `tools/shapes.mjs` | Draws the outlines. Run `npm run shapes` after a change. |
| `js/models.js` | The list of models, their sizes and how the pieces fit. |
| `js/pages.js` | Lays the pieces out on A4. |
| `js/drawing.js`, `js/easel.js` | Turn a finger drawing into layers. |
| `js/letters.js` | Turns typed letters into outlines. |
| `tools/build.mjs` | Writes the PDFs and the piece counts. Run `npm run build` after any change to the models. |
| `tools/check*.mjs` | Measure the templates and a set of random scribbles: margins, spacing, numbering, guide lines and balance. Run `npm test`. |

It needs Node 20 or later and no other packages.

## Licence

The code and the models are under the MIT licence. The fonts, Londrina Solid and Nunito, are under the SIL Open Font License (see `fonts/`).
