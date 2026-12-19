# Interactive Projects Collection

**English** | [简体中文](README.zh-CN.md)

Eighteen standalone browser projects with source code and the runtime assets they need: explore literary worlds, play games, browse research libraries, and discover history and mechanical principles. Most project interfaces are in Chinese.

| Project | Experience | How to run |
| --- | --- | --- |
| [Three Kingdoms](三国/) | A real-time 3D recreation of the Battle of Red Cliffs. | Static server → `/三国/` |
| [Water Margin](水浒传/) | Explore Liangshan Marsh and meet the heroes of Water Margin. | Static server → `/水浒传/` |
| [Grand View Garden](daguanyuan/) | Walk through the mansions and gardens of Dream of the Red Chamber. | Static server → `/daguanyuan/` |
| [Heavenly Palace](tiangong/) | Fly through the Heavenly Palace as the Monkey King. | Run `npm install` and `npm run dev` in this directory |
| [Mechanical Atlas](3d_structure/) | An interactive 3D exhibition of mechanical structures and principles. | Run `npm install` and `npm run dev` in this directory |
| [History: Mountains and Rivers](history/) | An interactive historical journey with timelines, maps, and media. | Static server → `/history/` |
| [GB / GBC Games](gb_game/) | A collection of browser games inspired by handheld classics. | Static server → `/gb_game/gb_game/` |
| [Pokémon Voxel World](pokemon_minecraft/) | Explore a block-built world with Pokémon-inspired adventures. | Static server → `/pokemon_minecraft/` |
| [Along the River](qingming_picture/) | Step into a 3D interpretation of Along the River During the Qingming Festival. | Static server → `/qingming_picture/` |
| [Star Strike](star_fox/) | A Star Fox-inspired 3D rail shooter. | Static server → `/star_fox/` |
| [Cooking Duel: 52 Episodes](chuka-1997/) | A fan-made cooking game covering all 52 episodes of the 1997 anime, with story mode, arena, daily challenge and two-player mode. The folder also holds an episode and character review page. | Static server → `/chuka-1997/season/` (review page: `/chuka-1997/`) |
| [Flavors of the Land](flavor-journey/) | An original cooking adventure across six cities, with six mini-games, an art gallery and a review checklist. | Static server → `/flavor-journey/` |
| [Clow Card Atlas](clow-atlas/) | A 3D gallery of 52 Clow Cards plus the movie-only card, with card archives and episode notes. | Static server → `/clow-atlas/` |
| [Star Seal: Awakening](clow-siege/) | A two-lane 2D tower-push card battler built on the Clow Card set. | Static server → `/clow-siege/` |
| [Kabutack: Peace Star](kabutack/) | A 3D robot action game with a 2v2 star-capture cup, local two-player mode and a 52-episode story campaign, plus a robot photo archive. | Open `/kabutack/和平星大作战.html` (dev version: `/kabutack/game/`) |
| [Spirited Away: Haku's Name](spirited-away/) | A 3D exploration game with a lantern boat race and bathhouse night shift, plus an art and location reference atlas. | Static server → `/spirited-away/prototype/` (atlas: `/spirited-away/research/`) |
| [Sakura Reference Room](sakura-research/) | A searchable offline library of characters, cards, episodes, manga, music and images for Cardcaptor Sakura. | Open `/sakura-research/index.html` |
| [Wataru Reference Library](wataru-research/) | A searchable offline library for the 1997 Wataru anime. `seven-realms/` holds the source of an action-puzzle game built on it. | Open `/wataru-research/神龙斗士资料馆.html`; after a local build, the game is at `/wataru-research/seven-realms/dist/创界山七境/index.html` |

GBC game entry: `/gb_game/gbc_game/03-zelda-links-awakening-dx.html`.

## Screenshots

Actual gameplay and application views captured in a local browser at 1440 × 900. These are running projects, not concept artwork.

### [Three Kingdoms](三国/)

A real-time 3D recreation of the Battle of Red Cliffs.

![Three Kingdoms running in the browser](docs/screenshots/three-kingdoms.png)

### [Water Margin](水浒传/)

Explore Liangshan Marsh and meet the heroes of Water Margin.

![Water Margin running in the browser](docs/screenshots/water-margin.png)

### [Grand View Garden](daguanyuan/)

Walk through the mansions and gardens of Dream of the Red Chamber.

![Grand View Garden running in the browser](docs/screenshots/daguanyuan.png)

### [Heavenly Palace](tiangong/)

Fly through the Heavenly Palace as the Monkey King.

![Heavenly Palace running in the browser](docs/screenshots/tiangong.png)

### [Mechanical Atlas](3d_structure/)

An interactive 3D exhibition of mechanical structures and principles.

![Mechanical Atlas running in the browser](docs/screenshots/mechanical-atlas.png)

### [History: Mountains and Rivers](history/)

An interactive historical journey with timelines, maps, and media.

![History: Mountains and Rivers running in the browser](docs/screenshots/history.png)

### [GB / GBC Games](gb_game/)

A collection of browser games inspired by handheld classics.

![GB / GBC Games running in the browser](docs/screenshots/gb-games.png)

### [Pokémon Voxel World](pokemon_minecraft/)

Explore a block-built world with Pokémon-inspired adventures.

![Pokémon Voxel World running in the browser](docs/screenshots/pokemon-voxel.png)

### [Along the River](qingming_picture/)

Step into a 3D interpretation of Along the River During the Qingming Festival.

![Along the River running in the browser](docs/screenshots/qingming.png)

### [Star Strike](star_fox/)

A Star Fox-inspired 3D rail shooter.

![Star Strike running in the browser](docs/screenshots/star-fox.png)

### [Cooking Duel: 52 Episodes](chuka-1997/)

The arena mode of the 52-episode cooking game.

![Cooking Duel arena on desktop](chuka-1997/docs/arena-desktop.jpg)

### [Flavors of the Land](flavor-journey/)

Story overview of the original cooking adventure.

![Flavors of the Land story overview](flavor-journey/docs/overview.jpg)

### [Clow Card Atlas](clow-atlas/)

![Clow Card Atlas home page](clow-atlas/preview.jpg)

### [Star Seal: Awakening](clow-siege/)

![Star Seal title screen](clow-siege/previews/title.jpg)

### [Kabutack: Peace Star](kabutack/)

![Kabutack 2v2 star-capture match](kabutack/game/match.jpg)

## Download

Choose **Code → Download ZIP** on GitHub, or clone this repository. The full collection is approximately 2.5 GB because it includes audio, models, videos, and 3D scenes. GitHub's compressed download size may differ.

## Run on Windows, macOS, or Linux

Node.js, Python, `node_modules`, and virtual environments are not bundled. Install the tools you need on your own computer. Normal gameplay does not require an API key; existing runtime media are included.

Most projects use ES Modules and need an HTTP server. Open them through a local server instead of double-clicking their HTML files.

From the collection root, choose one option:

```bash
# With Node.js installed (any platform)
npx --yes http-server . -p 8080 -c-1
```

```bash
# Windows, with Python installed
py -m http.server 8080
```

```bash
# macOS / Linux, with Python installed
python3 -m http.server 8080
```

Open `http://localhost:8080/` in your browser and select a project directory. Use a modern browser with WebGL support. Heavenly Palace uses WebGPU or WebGL depending on browser capabilities.

### Projects that need a build tool

`tiangong` and `3d_structure` are Vite projects. Install dependencies and start each project from its own directory; the terminal will display the local URL:

```bash
cd tiangong
npm install
npm run dev
```

Use the same commands inside `3d_structure` for Mechanical Atlas. Mechanical Atlas requires Node.js `^20.19.0 || >=22.12.0`. Each project's `package.json` and lockfile define its dependencies. Use `npm run build` to generate a production build.

## What is included

- Source code, project documentation, browser libraries, and existing runtime audio, images, videos, and models.
- No local API keys, credential files, environment-variable files, cloud-server operations notes, installed environments, caches, logs, or generation intermediates. The screenshots above are intentional documentation assets.
- The initial publication uses a fresh Git history rather than importing the original project histories.
- `history/productions` contains video-production projects and duplicate intermediate assets, so it is excluded. Videos used by the application remain under `history/assets`.
- Water Margin includes the Wusong model referenced by the code; duplicate generated models and intermediate exports are excluded.
- Three Kingdoms loads its required Three.js browser files from `三国/vendor/three`, with the Three.js license included. It does not need a bundled `node_modules` directory.

Audio-generation scripts are optional development tools. To regenerate media, configure your own service credentials. Local key files are excluded by `.gitignore`. Some original project documents refer to local credential paths; those credentials are not supplied.

### Files kept out of the eight newer projects

The eight projects added in December 2026 (`chuka-1997`, `flavor-journey`, `clow-atlas`, `clow-siege`, `kabutack`, `spirited-away`, `sakura-research`, `wataru-research`) are published without large media. The following stay on the author's machine and are listed in `.gitignore`:

- All `.mp4`, `.mov`, `.webm` and `.mkv` videos, including playthrough recordings, launch videos and the short cutscenes in `chuka-1997/season/films`. The cooking game shows the still image for each cutscene instead, and the skip button still works.
- All `.zip` release packages, such as the offline bundles and the Bilibili Toy packages. Some project READMEs still link to them.
- Blender `.blend` source files.
- High-resolution image galleries in `chuka-1997/图库` (game assets, character, dish and utensil galleries) and the recording and promo folders of `chuka-1997`.
- Model files and render stills under `kabutack/review` (the review pages themselves are kept, so the model viewers there open without models), plus the walkthrough and launch videos in `kabutack/release`.
- The bundled single-file HTML builds in `clow-atlas/dist` and `clow-siege/dist`. Open each project's `index.html` instead, or run `python tools/standalone.py` (atlas) or `npm run build` (siege) to rebuild them.
- In `sakura-research`: the locally saved images, card art, scores, audio, 3D models, the single-file builds of the Star Seal card game and the Clow Card 3D atlas, old backups and the intro video voice-over.
- `spirited-away/output` (built offline HTML and recordings), `wataru-research/本地素材库` (local third-party media), `wataru-research/seven-realms/dist` and `wataru-research/seven-realms/验收` (the built Seven Realms game, its test build and review screenshots), and `qingming_picture/studio` (a local high-quality edition with large textures).

Original documentation, source records, third-party licenses, and attribution notices remain in the individual project directories.
