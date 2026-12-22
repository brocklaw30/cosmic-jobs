import * as THREE from 'three';
import * as core from './core.js';
import { save, store, own, owns, friend } from './save.js';
import { PEOPLE, SMALLTALK } from './people.js';
import { PARTS } from './aliens.js';
import { PRODUCTS } from './items.js';
import ship from './places/ship.js';
import cook from './places/cook.js';
import garage from './places/garage.js';
import post from './places/post.js';
import clinic from './places/clinic.js';
import shop from './places/shop.js';

core.setPlaces({ ship, cook, garage, post, clinic, shop });
core.enter('ship');
core.renderer.setAnimationLoop(core.tick);

// ---------- ENTER VR button ----------
const btn = document.getElementById('vr'), xr = navigator.xr; let session = null;
const no = why => { btn.disabled = true; btn.textContent = why; };
if (!window.isSecureContext) no('VR needs an https link');
else if (!xr) no('Open this link in your headset browser for VR');
else xr.isSessionSupported('immersive-vr').then(ok => {
  if (!ok) return no('No VR headset found here. Open this link in your Quest browser');
  btn.disabled = false; btn.textContent = 'ENTER VR';
  btn.onclick = async () => {
    if (session) return session.end();
    try {
      session = await xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] });
      session.addEventListener('end', () => { session = null; btn.textContent = 'ENTER VR'; }); btn.textContent = 'EXIT VR'; await core.renderer.xr.setSession(session);
    } catch (e) { btn.textContent = 'VR could not start. Tap to try again'; console.warn(e); }
  };
}).catch(() => no('VR is blocked here. Open the game in its own browser tab'));

window.cosmic = { ...core, save, store, own, owns, friend, PEOPLE, SMALLTALK, PARTS, PRODUCTS, THREE };   // for poking at the game from the console
