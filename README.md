# Cosmic Grub

A VR cooking game that runs in the browser. You're the cook in a space burger truck, serving fussy aliens.
Built with [three.js](https://threejs.org), [cannon-es](https://github.com/pmndrs/cannon-es) and WebXR.

## Play on a Quest

1. In this repository, open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
2. After a minute or so, open the Pages link in the headset's browser.
3. Press **ENTER VR**.

VR needs an `https` link, so opening the file directly only gives you the mouse version.

## How to play

Read the order bubble, stack the burger from the bottom up, and ring the bell.
Patties take 6 seconds to cook and burn after 16. Six customers make a shift.

| | VR | Mouse |
|---|---|---|
| Grab | Trigger or grip | Drag |
| Serve | Touch the bell | Click the bell or press Space |
| Turn | Right stick | Drag empty space, or A / D |
| Height | Left stick up / down | - |
| Music | Touch the radio | Click the radio |

For a drink, hold a cup under the FIZZ nozzle, then put it on the purple coaster.

## Change the game

`index.html` is generated. Edit the files in `src/`, then:

```
npm install
npm run build
```

- `src/main.js`: the truck, grabbing, cooking, customers. Settings are at the top.
- `src/models.js`: how ingredients and aliens look
- `src/orders.js`: orders and scoring
- `src/audio.js`: sounds and music
