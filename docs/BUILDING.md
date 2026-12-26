# Building EGGRUNNER

You need this repo and [PARENA](https://github.com/emilyspringerton/PARENA) checked out side by side, LLVM 18 (`llvm-18` and `lld-18` on Ubuntu), node 22.13 or later, and `zip`.
PARENA is pinned to the commit in `.github/workflows/build.yml`.

```bash
export LLVM_TOOLCHAIN_ROOT=/                                   # where usr/lib/llvm-18 is
make -C ../PARENA .parena-bootstrap
scripts/build.sh dist/web dist/eggrunner-itch.zip              # the folder, and the zip for itch.io
node tests/game.mjs dist/web/game.wasm                         # every course can be finished, and has its three stars
npm i --no-save playwright-core && CHROME=$(which google-chrome) node tests/page.mjs dist/web     # plays the page in a frame, as itch shows it
python3 -m http.server -d dist/web                             # to play it
```

Every push to `main` does all that and keeps `dist/web` as the artifact `eggrunner-itch`. GitHub zips it with `index.html` at the top, so what you download goes to itch.io as it is.
What to fill in there: [itch/PAGE.md](../itch/PAGE.md).

## What is where

| | |
|---|---|
| `game/run/` | the game, in PARENA: the courses (`eg_tracks`), him on them (`eg_run`), the picture (`eg_view`), what the page may ask for (`eg_page`) |
| `game/engine/` | the software renderer and the raptor, from GF |
| `page/host/` | the page's script, in PARENA too, compiled to JavaScript. There is no hand-written JavaScript in the game |
| `page/web/` | the HTML, the CSS, the type |
| `tools/drive.mjs` | finds runs by itself; `tools/player.mjs` plays like a person, some of them clumsy |

## Making a course

A course is a line of text in `game/run/eg_tracks.prn`; the letters are explained at the top of it. After changing one:

```bash
scripts/wasm.sh game/eggrunner.modules /tmp/g.wasm
node tools/drive.mjs /tmp/g.wasm --prove      # writes tests/gold.json, a three-star run of each course. NOT PROVEN means change the course, or its time
node tools/drive.mjs /tmp/g.wasm --demo       # the title screen's run, if you changed Practice Square, or the physics
```

A star for the time asks for `track-par` ticks or fewer (60 a second), after eggs (0.2 s each) and flips (0.5 s each) are taken off. The gold star asks for every coin in one run.
