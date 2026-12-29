# Dogelon Mars: 2420

Mars, colonized for centuries. One rocket, one very good pilot. How far can you fly?

**[Play it in your browser](https://generaledwin.github.io/Dogelon2420/)**

[![Dogelon waving from his rocket in front of the Martian domes](public/cover2.jpg)](https://generaledwin.github.io/Dogelon2420/)

Hold **Space**, the mouse button or your finger to boost. Release to fall. Fly through the gates, grab the coins and climb the world leaderboard. Enter a pilot name once and every score counts. It works on desktop and mobile; a computer with a graphics card looks best.

| Key | Action |
| --- | --- |
| Space, W, Up, click, touch | Boost |
| P or Esc | Pause |
| R | Restart |
| M | Sound on or off |

![Flying past the domes and the highway](docs/flight.jpg)

## Run it yourself

You need Node 22 or newer.

```
npm install --legacy-peer-deps
npm run server   # leaderboard on port 8787, with a local test database
npm run dev      # the game on http://localhost:5199
```

`npm run build` writes the whole game to one file, `dist/index.html`. On Windows, keep the project in a short folder path or the local database may not start.

## How it is built

- `src/`: the game, in Three.js. The world, vehicles, textures and sounds are generated in code; Dogelon is a 3D model.
- `server/`: the leaderboard, a Cloudflare Worker with a D1 database. The game on GitHub Pages uses it too.
- The `gh-pages` branch holds the built game that GitHub Pages serves. `npm run deploy` updates the leaderboard server and the copy of the game on Cloudflare. To host your own copy, put your own database id in `wrangler.jsonc` and your own address in `src/game/board.js`.

## Leaderboard

Each flight gets a one-time ticket when it starts. The server only accepts a score that fits the distance flown and the time that really passed. That stops simple cheating, not a determined cheater. It stores your pilot name, best score, distance and coins, and a scrambled browser key so that only you can change your entry.

To remove an entry:

```
npx wrangler d1 execute DB --remote --command "DELETE FROM players WHERE name = 'Name'"
```
