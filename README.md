# Ember Hollow

[Play Ember Hollow on GitHub Pages](https://david-yu.github.io/mining-game/)

A third-person voxel adventure built with Three.js. Mine crystals, forge a diamond sword and survive three waves of rocklings before facing Cinderwing.

## How to play

- Hit red ore for dynamite. Each vein holds three charges and refills after 8.5 seconds. One blast can hit several rocklings.
- Follow the tracks into the Diamond Gallery. Click **Forge** or press **R** to walk to the cyan deposit and mine a diamond. Use the same control again to forge the sword.
- Collect two diamond orbs in the valley and three in the mine. Click the orb counter to walk to the nearest one. All five equip a shield that automatically blocks one hit, then recharges for six seconds.
- Cross either bridge to reach the Crystal Vault. Walk up to the chest to restore health and fill your dynamite belt. The **Exit** button guides you back outside.
- After the third wave, dodge the dragon's fireballs. Throw dynamite while Cinderwing flies and slash when it lands. If you fall during this fight, choose **Retry boss**.

| Action                     | Mouse and keyboard                      |
| -------------------------- | --------------------------------------- |
| Move                       | Arrow keys, WASD or click a destination |
| Approach or interact       | Click an object or enemy                |
| Look around                | Drag the view                           |
| Sprint                     | Hold Shift while moving                 |
| Jump                       | J, or Space before forging the sword    |
| Mine                       | Click ore or hold E nearby              |
| Throw dynamite             | Right-click or press F                  |
| Find diamond ore and forge | R or the sword button                   |
| Swing the sword            | Space or R after forging                |
| Pause, controls and sound  | Escape or H                             |

On touchscreens, tap to walk or interact, drag the left stick to move and swipe the view to look around. The three tool buttons mine, throw and forge or slash. Tap the up arrow to jump.

## Development

Run `npm ci` and `npm run dev` to start a local server. The game uses procedural geometry and textures, synthesized Web Audio effects and bundled fonts.

- `npm run build` creates a self-contained offline game at `dist/index.html`. Open it in a WebGL 2 browser.
- `npx playwright install chromium` installs the test browser. Run `npm test` to rebuild and check gameplay, desktop input and touch controls.
- Pushes to `main` trigger the GitHub Pages workflow in `.github/workflows/pages.yml`. It builds the game and publishes only the contents of `dist`.

The HTML file includes notices for Three.js, Pixelify Sans and Silkscreen.
