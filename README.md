# An Attempt at a World Philosophy Map

An interactive map of 717 thinkers and 3,240 links between them, for curious readers with no philosophy training.

**This is a draft. Facts are still being checked.** In a random sample of 72 cards, 18 had at least one wrong line. Many links have not been checked twice.

**Open the map:** https://torresjulianc1312.github.io/world-philosophy-map/

## Give feedback

- [Open an issue](https://github.com/torresjulianc1312/world-philosophy-map/issues) for an error, a missing thinker, or a comment on the code

If you report an error, please name the card and, if you can, a source.

## Labels that still need a source

Four identity labels on three living people do not have a published source yet. They stay on the map for now, and each of those cards says **Source needed**.

## How it is made

The files are in the `world-philosophy-map` folder.

- `index.html`: the page and its styles
- `app.js`: the map, cards, search, and filters
- `data/`: people, links, movements, and ideas

It uses no framework and needs no build step. To run it on your computer, start `python3 -m http.server` in this folder and open http://localhost:8000. Fonts load from Google Fonts.

The text, data, and code were written with the help of Claude, an AI model.
