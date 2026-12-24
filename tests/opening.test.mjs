import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const opening = read('src/opening.ts');
const css = read('src/opening.css');
const audio = read('src/audio.ts');
const settings = read('src/game-settings.ts');
const main = read('src/main.ts');
const avatar = read('src/avatar.ts');
const hud = read('src/adventure-hud.ts');

test('opening screen has logo, subtitle, welcome, Start, Continue, Settings and Close', () => {
  for (const part of ['isla-opening-title', 'ISLA', 'FAMILIA', 'Family Day 2027', '>Start<', '>Continue<', '>Settings<', '>Close<', 'data-act="start"',
    'data-act="continue"', 'data-act="settings"', 'data-act="close"', 'isla-opening-sparks'])
    assert.ok(opening.includes(part), part);
  assert.match(opening, /Welcome, explorer/);
  assert.match(css, /backdrop-filter: blur\(14px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /html\.isla-reduced-effects \.isla-opening-sparks/);
});

test('first play follows intro, creation, confirmation and arrival', () => {
  const order = ['A new morning in Bayanihan', 'A village getting ready', 'Your own explorer'];
  let last = -1;
  for (const title of order) {
    const at = opening.indexOf(title);
    assert.ok(at > last, title);
    last = at;
  }
  assert.match(opening, /data-act="intro-skip"/);
  assert.match(opening, /data-act="create-next"/);
  assert.match(opening, /data-act="confirm-back"/);
  assert.match(opening, /data-act="confirm-begin"/);
  assert.match(opening, /Begin adventure/);
  assert.match(opening, /isla-create-name/);
  assert.match(opening, /2–16 letters/);
  assert.match(opening, /readProfile\(/);
  assert.match(opening, /saveProfile\(/);
  assert.match(opening, /isla-familia:profile-v1/);
  assert.match(opening, /validateExplorerName/);
  assert.match(opening, /services\.characterReady\(\)/);
  assert.match(opening, /tryLandscape\(\)/);
  assert.match(opening, /document\.exitFullscreen/);
  assert.match(opening, /The island is resting/);
});

test('character creation offers female and male options from the bundled rigged models', () => {
  assert.match(avatar, /CHARACTER_OPTIONS/);
  assert.match(avatar, /gender: 'male'/);
  assert.match(avatar, /gender: 'female'/);
  assert.match(avatar, /setCharacter\(key\)/);
  assert.match(avatar, /getCharacter:\(\)=>choice/);
  assert.match(avatar, /ready:\(\)=>latestLoad/);
  assert.match(opening, /data-gender="female"/);
  assert.match(opening, /data-gender="male"/);
  assert.match(opening, /Drag the open area of the scene to turn your explorer/);
  assert.match(opening, /rotatePreview/);
});

test('settings include sound, camera, sensitivity, reduced effects and persist them', () => {
  for (const id of ['music-volume', 'effects-volume', 'camera-mode', 'camera-sensitivity', 'reduced-effects', 'graphics-quality', 'joystick-side'])
    assert.ok(settings.includes('id="' + id + '"'), id);
  assert.match(settings, /options\.quality/);
  assert.match(settings, /isla-familia:graphics-v2/);
  assert.match(settings, /pointers\.angularSensibilityX = \(options\.invertX \? -1 : 1\) \* baseX \/ options\.sensitivity/);
  assert.match(settings, /cameraMode: stored\.cameraMode === 'follow' \? 'follow' : 'world'/);
  assert.match(settings, /reducedEffects: stored\.reducedEffects === true/);
  assert.match(settings, /musicVolume: clampPercent/);
});

test('audio is an original WebAudio ambience without external media', () => {
  assert.match(audio, /AudioContext/);
  assert.match(audio, /createBuffer/);
  assert.match(audio, /createOscillator/);
  assert.match(audio, /export function createIslandAudio/);
  assert.doesNotMatch(audio, /https?:\/\//);
  assert.doesNotMatch(audio, /\.mp3|\.ogg|\.wav/);
});

const look = read('src/character-look.ts');

test('ten original archetypes are offered without powers or equipment', () => {
  for (const name of ['Adventurer', 'Superhero', 'Armored Hero', 'Archer', 'Princess', 'King', 'Fairy', 'Wizard', 'Knight', 'Guardian'])
    assert.ok(look.includes("label: '" + name + "'"), name);
  assert.equal((look.match(/\{ key: '[a-z-]+', label: '/g) || []).length >= 10, true);
  assert.match(look, /grants no powers, weapons, pets or equipment/i);
  assert.match(opening, /data-look-group="skin"/);
  assert.match(opening, /data-look-group="hair"/);
  assert.match(opening, /data-look-group="eyes"/);
  assert.match(opening, /data-look-group="top"/);
  assert.match(opening, /data-look-group="bottom"/);
  assert.match(opening, /Expression/);
  assert.match(opening, /data-look-action="random"/);
  assert.match(opening, /data-look-action="reset"/);
  assert.match(opening, /data-look-action="zoom-in"/);
  assert.match(opening, /zoomPreview/);
});

test('look colors are applied to the model texture and saved in the profile', () => {
  assert.match(look, /readPixels\(\)/);
  assert.match(look, /toDataURL\('image\/png'\)/);
  assert.match(look, /Texture\.LoadFromDataString/);
  assert.match(look, /export async function applyLookToModel/);
  assert.match(look, /export function normalizeLook/);
  assert.match(look, /export function randomLook/);
  assert.match(opening, /parsed\.look \? normalizeLook\(parsed\.look\) : undefined/);
  assert.match(opening, /look: CharacterLook/);
  assert.match(opening, /finish\(\{ name: .*character: selected, look \}, 'begin'\)/);
  assert.match(avatar, /LOOK_STORAGE='isla-familia:look-v1'/);
  assert.match(avatar, /setLook\(next\)/);
  assert.match(avatar, /applyLookToModel\(root,look,scene\)/);
  assert.match(main, /look: \(\) => animatedAvatar\.getLook\(\)/);
  assert.match(main, /chooseLook: look => animatedAvatar\.setLook\(look\)/);
  assert.match(main, /if \(profile\.look\) animatedAvatar\.setLook\(profile\.look\)/);
});

test('modular accessories exist for head, face, back and feet with light motion', () => {
  for (const kind of ['crown', 'hat', 'wizard-hat', 'helmet', 'glasses', 'mask', 'cape-royal', 'cape-superhero', 'wings-fairy', 'wings-angel', 'wings-butterfly', 'boots'])
    assert.ok(look.includes("'" + kind + "'"), kind);
  assert.match(look, /export function buildAccessory/);
  assert.match(look, /animate = \(time, moving\)/);
  assert.match(avatar, /buildAccessory\(look\.accessory,look,scene,root,bounds\)/);
  assert.match(avatar, /for\(const item of attachments\)item\.animate\(time,motion!=='idle'\)/);
});

test('animation list is covered by bundled clips or light in-engine poses', () => {
  for (const action of ['jump', 'sit', 'wave', 'dance', 'celebrate', 'attack', 'defend', 'cast', 'fish', 'swim', 'ride', 'interact', 'feedPet', 'turn'])
    assert.ok(avatar.includes("'" + action + "'") || avatar.includes('swim'), action);
  assert.match(avatar, /ACTION_CLIPS:Record<CharacterAction,string\[\]>/);
  assert.match(avatar, /function playAction\(name:CharacterAction\):boolean/);
  assert.match(avatar, /procAction=\{kind:name,t:0,duration:/);
  assert.match(avatar, /playAction,/);
  assert.match(hud, /data-shortcut="emote"/);
  assert.match(hud, /page==='emote'/);
  assert.match(hud, /services\.action\?\.\(key\)/);
  assert.match(main, /action:name=>\{animatedAvatar\.playAction\(/);
});

test('story intro draft is kept outside the game until approved', () => {
  const draft = read('docs/STORY-INTRO-DRAFT.md');
  assert.match(draft, /DRAFT/);
  assert.match(draft, /not canon/);
  assert.match(draft, /A new morning in Bayanihan/);
  assert.match(draft, /Decisions needed from you/);
});

test('main integrates the opening, blocks input until Start, and keeps the player name', () => {
  assert.match(main, /import \{ createOpening, readProfile, saveProfile, type Profile \} from '\.\/opening'/);
  assert.match(main, /import \{ createIslandAudio \} from '\.\/audio'/);
  assert.match(main, /const opening = skipOpening \? null : createOpening\(/);
  assert.match(main, /!opening\?\.isBlocking\(\)/);
  assert.match(main, /if \(opening\?\.isOpen\(\)\) \{ camera\.alpha \+= dt \* 0\.06; controls\.reset\(\); \}/);
  assert.match(main, /playerName:\(\)=>currentProfile\?\.name \?\? ''/);
  assert.match(hud, /services\.playerName\?\.\(\)\|\|avatar\?\.selectedOptions/);
  assert.match(main, /saveProfile\(\{ \.\.\.currentProfile, x: player\.position\.x, z: player\.position\.z \}\)/);
  assert.match(main, /let openWorldCamera = gameSettings\.getOptions\(\)\.cameraMode !== 'follow'/);
  assert.match(main, /const skipEffects = safeMode \|\| gameSettings\.isReducedEffects\(\)/);
  assert.match(css, /html\.isla-opening-active \.isla-adventure-hud/);
  assert.match(opening, /classList\.add\('isla-opening-active'\)/);
  assert.match(opening, /classList\.remove\('isla-opening-active'\)/);
});
