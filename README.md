# Cosmic Jobs

A VR game about alien jobs. Design your alien, pick a planet from your spaceship, impress the boss, get promoted, and spend your paychecks on the shopping planet. It runs in the browser, so there is nothing to install.

Built with [three.js](https://threejs.org), [cannon-es](https://github.com/pmndrs/cannon-es) and WebXR.

## Play on a Quest

1. In this repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
2. After a minute or so, open the Pages link in the headset's browser.
3. Press **ENTER VR**.

VR only works from an `https` link like that one. Opening the file directly gives you the mouse version.

## Planets

- **Grubulon, Cosmic Diner Chef:** grill patties (cooked after 6 seconds, burnt after 16, on fire after 24), raid the fridge behind you, and use the machine station on your left. Its four buttons swap between a radioactive microwave, a blender, a toaster and a sink. Try putting odd things in the microwave.
- **Rustorb, Saucer Mechanic:** swap broken parts, scrub mud, hammer dents, pour star fuel, spray paint.
- **Postopia, Parcel Post Clerk:** pack the box, shrink giant items with the shrink ray, stamp it, add a ribbon, pick a destination planet, and launch it.
- **Medulla, Alien Doctor:** pull out whatever they swallowed, plug in organs, mix potions, zap them, and give silly shots.
- **Zorptown:** buy outfits, hats, extras, body parts, skins, and decorations for your ship. Stock and half-price sales change every day, and after every day you work.

Each day has five customers. Perfect orders and happy aliens earn tips and promotions, and higher ranks get better wages and harder orders. Throwing things at the boss costs $1 a hit. From day two of each job, some days have an event: low gravity, double tips, tiny customers, space bugs, donut rain or disco.

## Your look

Your first design is free: pick anything, then press DONE twice to keep it. After that you can only wear what you own, and everything new is sold on Zorptown.

The purple SHIP COLOR button on the ship's right-hand counter repaints your ship.

## Friends

Ten regulars visit your counter, each with their own taste: Morbella wants her patties burnt, Krog refuses bread, and Agent Bleep keeps part of his order classified. Every visit starts with a chat where you pick one of three answers. Kind answers, perfect orders and not throwing things at them build friendship. Friends tip more, wait longer, give presents, and tell you more of their story. Ring the bell to skip a chat. Your friends list is on the ship.

## Controls

| | VR | Mouse |
|---|---|---|
| Grab | Trigger or grip | Drag |
| Grab from afar | Point until a dot appears, then trigger | - |
| Answer a customer | Touch an answer, or point and pull the trigger | Click it, or press 1, 2 or 3 |
| Buttons and bell | Touch them | Click (Space rings the bell) |
| Turn | Right stick | Drag empty space, W A S D, or drag an item to the screen edge |
| Height | Left stick up / down | - |
| Music | Button on the radio | Button on the radio, or M |

Progress is saved in the browser you play in.

Dropped items vanish after about 6 seconds, or 25 if you cooked or made them. In VR you can eat food by bringing it to your mouth.

## Change the game

`index.html` is generated. Edit the files in `src/`, then run `npm install` once and `npm run build` after each change.

- `src/places/`: one file per planet, plus the ship. `job.js` has wages and promotion rules at the top
- `src/places/job.js`: also has the daily events
- `src/people.js`: the regulars and everything they say
- `src/items.js`: everything you can pick up, and the shop stock and prices
- `src/aliens.js`: body shapes, colors, hats, the boss
- `src/core.js`: VR hands, physics, teleporting
