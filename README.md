# Cosmic Jobs

A VR game about alien jobs. Design your alien, pick a planet from your spaceship, impress the boss, get promoted, and spend your paychecks on the shopping planet. It runs in the browser, so there is nothing to install.

Built with [three.js](https://threejs.org), [cannon-es](https://github.com/pmndrs/cannon-es) and WebXR.

## Play on a Quest

1. In this repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
2. After a minute or so, open the Pages link in the headset's browser.
3. Press **ENTER VR**.

VR only works from an `https` link like that one. Opening the file directly gives you the mouse version.

## Planets

- **Grubulon, Burger Truck Cook:** grill patties (cooked after 6 seconds, burnt after 16), stack burgers, pour drinks.
- **Rustorb, Saucer Mechanic:** pull out broken parts, plug in new ones, scrub mud, spray paint.
- **Postopia, Parcel Post Clerk:** pack the box, tap it with the right stamp, add a ribbon.
- **Zorptown:** buy hats, accessories, skins, and decorations for your ship.

Each day has five customers. Perfect orders and happy aliens earn tips and promotions, and higher ranks get better wages and harder orders. Throwing things at the boss costs $1 a hit.

## Controls

| | VR | Mouse |
|---|---|---|
| Grab | Trigger or grip | Drag |
| Grab from afar | Point until a dot appears, then trigger | - |
| Buttons and bell | Touch them | Click (Space rings the bell) |
| Turn | Right stick | Drag empty space, or A / D |
| Height | Left stick up / down | - |
| Music | Button on the radio | Button on the radio, or M |

Progress is saved in the browser you play in.

## Change the game

`index.html` is generated. Edit the files in `src/`, then run `npm install` once and `npm run build` after each change.

- `src/places/`: one file per planet, plus the ship. `job.js` has wages and promotion rules at the top
- `src/items.js`: everything you can pick up, and the shop stock and prices
- `src/aliens.js`: body shapes, colors, hats, the boss
- `src/core.js`: VR hands, physics, teleporting
