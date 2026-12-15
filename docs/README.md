# Pokémon Refrain Damage Calculator

A Refrain-specific damage calculator based on the [Unified Nuzlocke Calculator](https://github.com/ForwardFeed/unc) and [Smogon damage calculator](https://github.com/smogon/damage-calc).

## Local use

The archive includes the compiled calculator in `dist/`. From this directory, serve it over HTTP:

```sh
python -m http.server 8001 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:8001/refrain/index.html`. Import the complete mGBA export to load Pokémon and inventory. The trainer editor is at `/refrain/trainereditor.html`.

## Development

- `src/refrain/`: Refrain trainer data, settings, mechanics overrides and UI extensions.
- `src/js/`, `src/css/`, `src/img/`: shared interface code and assets.
- `calc/src/`: damage engine source; `calc/dist/`: compiled engine.
- `refrain_import.py`: trainer-data import from `trainers.party` and `src/refrain/data/refrain_trainer_order.json`.

After changing interface or data files, run `node build view` to copy the source and compiled engine into `dist/`. To recompile the engine, install Node.js dependencies with `npm install` and use `node build`. For static hosting, publish the contents of `dist/` with the directory structure intact. External sprite assets require internet access.

## Credits and license

- ForwardFeed and contributors — Unified Nuzlocke Calculator.
- Honko and other contributors — Smogon damage calculator.
- May8th1995 — Pokémon sprite assets and upstream calculator contributions.
- msikma — PokéSprite item assets.
- interact.js and other bundled library contributors.

See `LICENSE`, `calc/LICENSE`, `import/LICENSE`, and the notices included with the bundled dependencies.
