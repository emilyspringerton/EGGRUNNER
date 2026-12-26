# Where this comes from

EGGRUNNER is a soft fork of the title screen of [GF](https://github.com/emilyspringerton/GF), where a raptor runs across a practice square behind the menu. Taken at GF `b1ad98a`.
Soft: the files were copied, the history was not, and nothing here is sent back or pulled in by itself.

| Here | From GF |
|---|---|
| `game/engine/*.prn` | `gf/engine/` and `gf/arcade/` (`sp_mem`, `sp_gfx` without its text, `sp_3d` with four new surfaces, the raptor's model and clips) |
| `game/music.modules`, `scripts/wasm.sh`, `scripts/ts_strip.mjs` | the build, and the list of soundtrack modules, which are read out of PARENA |
| `page/web/fonts/` | Barlow, under the SIL Open Font License (`OFL.txt`) |
| the look of `page/web/style.css`, the sound and music code in `page/host/eg_sound.prn` | `shankphone/` |

New here: everything in `game/run/`, the page, the tools and the tests.

There is no license file. Nobody has chosen one yet.
