# Ember Hollow

[Play Ember Hollow on GitHub Pages](https://david-yu.github.io/mining-game/)

A third-person voxel adventure built with Three.js. Mine crystals, forge a diamond sword and survive three waves of rocklings before facing Cinderwing.

## How to play

- Hit red ore for dynamite. Each vein holds three charges and refills after 8.5 seconds. One blast can hit several rocklings.
- Follow the tracks into the Diamond Gallery. Click **Forge** or press **R** to walk to the cyan deposit and mine a diamond. Use the same control again to forge the sword.
- Collect two diamond orbs in the valley and three in the mine. Click the orb counter to walk to the nearest one. All five equip a shield that automatically blocks one hit, then recharges for six seconds.
- Cross either bridge to reach the Crystal Vault. Walk up to the chest to restore health and fill your dynamite belt. The **Exit** button guides you back outside.
- After the third wave, dodge the dragon's fireballs. Throw dynamite while Cinderwing flies and slash when it lands. If you fall during this fight, choose **Retry boss**.

## Building with iron

1. Hold **I**, click a silver deposit, or choose **Build → Mine iron**. Each strike gives 5 iron. You can find iron in the valley and underground.
2. Press **B** or tap **Build** to pause combat and choose a piece. A block costs 1 iron. A tower costs 10 and requires flat ground outdoors.
3. Click or tap a spot to build there. You can also use **Place** or **Enter** to accept the suggested position. A turquoise preview marks a valid spot. For custom buildings, select the top or side of an existing block to extend it.
4. Choose **Remove** and select a piece to recover its iron. Choose **Done** to return to combat.

Click the tower or press **C** nearby to walk through the doorway and climb the ladder. Use the same control to descend. Rocklings cannot enter the tower or hurt you inside. Throw dynamite from the roof and watch for dragon fire. Buildings last across waves and boss retries. Restarting the game clears them.

## Controls and music

| Action                     | Mouse and keyboard                      |
| -------------------------- | --------------------------------------- |
| Move                       | Arrow keys, WASD or click a destination |
| Approach or interact       | Click an object or enemy                |
| Look around                | Drag the view                           |
| Sprint                     | Hold Shift while moving                 |
| Jump                       | J, or Space before forging the sword    |
| Mine                       | Click ore or hold E nearby              |
| Mine iron                  | I or click a silver deposit             |
| Build                      | B to open or close, Enter to place      |
| Climb or descend           | C or click a tower                      |
| Throw dynamite             | Right-click or press F                  |
| Find diamond ore and forge | R or the sword button                   |
| Swing the sword            | Space or R after forging                |
| Pause, controls and sound  | Escape or H                             |
| Toggle music               | M                                       |

On touchscreens, tap to walk or interact, drag the left stick to move and swipe the view to look around. The three tool buttons mine, throw and forge or slash. Tap the up arrow to jump.

Choose **Enable sound** to hear a short chime and start the original ’90s-style MIDI loop [Crystal Rush](src/crystal-rush.mid) before playing. A gameplay input also starts audio. Press **M** to toggle music. The pause menu has separate music and effects controls, plus **Test sound** to play the chime while paused.

## Development

Run `npm ci` and `npm run dev` to start a local server. The game uses procedural geometry and textures, synthesized Web Audio effects and bundled fonts.

- `npm run build` creates a self-contained offline game at `dist/index.html`. Open it in a WebGL 2 browser.
- `npx playwright install chromium` installs the test browser. Run `npm test` to rebuild and check gameplay, desktop input and touch controls.
- Pushes to `main` trigger the GitHub Pages workflow in `.github/workflows/pages.yml`. It builds the game and publishes only the contents of `dist`.

The HTML file includes notices for Three.js, midi-file, Pixelify Sans and Silkscreen.
