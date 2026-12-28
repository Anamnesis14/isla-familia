import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/graphics-pass.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('world art pass uses deterministic procedural painted textures',()=>{
 for(const part of ['painted meadow','sandstone paving','warm road cobblestones','soft cream plaster','terracotta roof tiles','dappled leafy canopy','warm bamboo grain'])assert.ok(src.includes(part),part);
 assert.match(src,/DynamicTexture/);assert.match(src,/rand\(8317\)/);assert.match(src,/paintedMeshes/);
});
test('painted pass is applied after building original world geometry',()=>{
 assert.ok(main.indexOf('pitchedRoof(\'store\'')<main.indexOf('improveWorldGraphics(scene);'));
 assert.match(main,/import \{ improveWorldGraphics \}/);
});

test('world defaults to balanced, softly lit daytime across all seven villages',()=>{
 const atmosphere=readFileSync(new URL('../src/island-atmosphere.ts',import.meta.url),'utf8');
 const coast=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
 const hemispheric=Number(main.match(/daylight\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const directional=Number(main.match(/sun\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const exposure=Number(main.match(/scene\.imageProcessingConfiguration\.exposure\s*=\s*([\d.]+)/)?.[1]);
 assert.ok(hemispheric>=0.8&&hemispheric<=1.1,'shaded buildings need adequate ambient daylight');
 assert.ok(directional>=0.8&&directional<=1.1,'main sunlight must remain vivid but not overexposed');
 assert.ok(exposure>=0.9&&exposure<=1.05,'daylight exposure should preserve bright surface details');
 assert.match(main,/daylight\.groundColor = new Color3\(\.66,\.74,\.65\)/);
 assert.match(atmosphere,/Isla Familia painted clear midday sky/);
 assert.match(atmosphere,/#dfd9c8/);
 assert.match(atmosphere,/#a9cbdc/);
 assert.match(coast,/scene\.fogColor=new Color3\(\.81,\.91,\.94\)/);
 assert.doesNotMatch(atmosphere,/painted dusk-to-blue sky/);
 assert.doesNotMatch(main,/DefaultRenderingPipeline|GlowLayer|BloomEffect/);
});

test('graphics pass keeps authored colorful building palettes',()=>{
 assert.match(src,/mesh\.material\?\.name==='cream walls'/);
 assert.match(src,/mesh\.material\?\.name==='terracotta roofs'/);
 assert.doesNotMatch(src,/name\.endsWith\(' walls'\) && !name\.startsWith/);
});
test('Bayanihan storefront and station have detailed three-dimensional dressing',()=>{
 for(const name of ['sari-sari hanging lantern','sari-sari outdoor display shelf','sari-sari planter pot','store raised ridge cap','jeepney stop exposed rafter','jeepney shelter raised roof crest'])
  assert.ok(main.includes(name),name);
});
test('basilica retains distinct marble and walnut grain materials',()=>{
 for(const name of ['basilica warm veined marble','basilica carved walnut grain'])
  assert.ok(src.includes(name),name);
});
test('landscape crown details stay in the merged geometry batches',()=>{
 const landscape=readFileSync(new URL('../src/bayanihan-landscape.ts',import.meta.url),'utf8');
 assert.match(landscape,/Offset miniature crown clusters/);
 assert.match(landscape,/Mesh\.MergeMeshes\(meshes,true,true\)/);
});

test('outer villages preserve original landmarks while layering vegetation',()=>{
 const outer=readFileSync(new URL('../src/outer-islands.ts',import.meta.url),'utf8');
 for(const landmark of ['moonflower balete wide trunk','festival raised bamboo performance stage','market fountain carved basin','fishing lighthouse tapered stone tower','fighting arena sculpted sand platform'])
  assert.ok(outer.includes(landmark),landmark);
 assert.match(outer,/forest layered leafy crown/);
 assert.match(outer,/forest floor moonflower cluster/);
});
test('Farm graphics keep barn, cottage and orchard locations',()=>{
 const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
 for(const landmark of ['Farm red barn','Farm cottage','Farm windmill tower','Farm orchard layered canopy','Farm barn roof fascia','Farm cottage painted eave'])
  assert.ok(farm.includes(landmark),landmark);
});

test('reference-inspired HUD preserves functional existing game shortcuts',()=>{
 const hud=readFileSync(new URL('../src/adventure-hud.ts',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/adventure-hud.css',import.meta.url),'utf8');
 for(const part of ['.jeepney-mini','.residential-open','.settings-toggle',
   '.guide-talk','.garden-action','.basilica-pray','.basilica-light-candle',
   '.jeepney-board-nearby','VILLAGE_CENTERS','aria-label="Quick game menu"'])
  assert.ok(hud.includes(part),part);
 assert.match(hud,/target\.click\(\)/);
 assert.match(hud,/\.isla-hud-interact/);
 assert.match(css,/\.isla-location-ribbon/);
 assert.match(css,/\.stick-knob::after/);
 assert.match(main,/const adventureHud = createAdventureHud\(\(\) => \{/);
 assert.match(main,/adventureHud\.update\(player\.position\.x, player\.position\.z\)/);
});
test('default character uses a rigged textured GLB instead of temporary primitive parts',()=>{
 const avatar=readFileSync(new URL('../src/avatar.ts',import.meta.url),'utf8');
 assert.match(avatar,/let choice:AvatarChoice='skater'/);
 assert.ok(avatar.includes("file:'avatar-skater.glb'"));
 assert.ok(readFileSync(new URL('../public/models/avatar-skater.glb',import.meta.url)).length>1000,'bundled GLB exists');
 assert.match(avatar,/SceneLoader\.ImportMeshAsync/);
 assert.match(avatar,/className='isla-character-curtain'/);
 assert.match(avatar,/changeMotion\(requestedMotion\)/);
 assert.doesNotMatch(main,/characterPart\(/);
 assert.doesNotMatch(main,/chibi big round face/);
 assert.match(main,/const animatedAvatar = createAnimatedAvatar\(scene, player, leap\)/);
});
test('landscape action cluster is functional, and reverse joystick layout stays usable',()=>{
 const hud=readFileSync(new URL('../src/adventure-hud.ts',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/adventure-hud.css',import.meta.url),'utf8');
 for(const selector of ['.isla-hud-actions',
   '.isla-hud-action-look','.isla-hud-interact'])
  assert.ok(css.includes(selector),selector);
 assert.match(hud,/focus\.addEventListener\('click',\(\)=>\{/);
 assert.match(hud,/const openWorld=toggleCameraMode\(\)/);
 assert.match(hud,/focus\.setAttribute\('aria-label',openWorld\?'World camera, switch to Follow':'Follow camera, switch to World'\)/);
 assert.match(main,/const adventureHud = createAdventureHud\(\(\) => \{\s*openWorldCamera = !openWorldCamera;/);
 assert.match(hud,/focus\.setAttribute\('aria-pressed',String\(openWorld\)\)/);
 assert.match(hud,/class="isla-hud-action-map"/);
 assert.match(hud,/aria-label="Open world map"/);
 assert.match(hud,/interact\.disabled=!target/);
 assert.match(css,/html\[data-joystick-side="right"\] \.isla-hud-actions/);
 assert.match(css,/\.isla-portrait-face/);
});
test('round minimap cursor follows player orientation without changing station discovery',()=>{
 const map=readFileSync(new URL('../src/jeepney-map.ts',import.meta.url),'utf8');
 assert.match(map,/id="isla-mini-heading"/);
 assert.match(map,/const headingDegrees=player\.rotation\.y\*180\/Math\.PI/);
 assert.match(map,/miniHeading\.setAttribute\('transform'/);
 assert.match(map,/discoverStops\(player\.position\.x, player\.position\.z, unlocked\)/);
});

test('mini map is centered on the player and zooms a local slice of the actual world',()=>{
 const map=readFileSync(new URL('../src/jeepney-map.ts',import.meta.url),'utf8');
 assert.match(map,/id="isla-mini-camera"/);
 assert.match(map,/const zoom=2\.25/);
 assert.match(map,/miniCamera\.setAttribute\('transform'/);
 assert.match(map,/miniYou\.setAttribute\('cx','50'\)/);
 assert.match(map,/miniHeading\.setAttribute\('transform'/);
});
test('mobile profile progression uses true discovered jeepney stops, not fake XP',()=>{
 const hud=readFileSync(new URL('../src/adventure-hud.ts',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/adventure-hud.css',import.meta.url),'utf8');
 assert.match(main,/discoveries:jeepneyMap\.discoveries/);
 assert.match(hud,/const visited=discoveries\(\)/);
 assert.match(hud,/visited\.size\/STOPS\.length/);
 assert.match(css,/\.isla-explore-track/);
 assert.match(css,/\.isla-explore-fill/);
 assert.match(main,/camera\.alpha = Math\.atan2\(-Math\.cos\(player\.rotation\.y\), -Math\.sin\(player\.rotation\.y\)\)/);
});

test('landscape action controls keep side-position overrides for both joystick modes',()=>{
 const css=readFileSync(new URL('../src/adventure-hud.css',import.meta.url),'utf8');
 assert.match(css,/html\[data-joystick-side="left"\] \.isla-hud-actions \.isla-hud-interact/);
 assert.match(css,/html\[data-joystick-side="right"\] \.isla-hud-actions \.isla-hud-interact/);
 assert.match(css,/left:auto;right:0/);
});

test('screenshot feedback reduces redundant HUD panels and oversize movement thumbstick',()=>{
 const css=readFileSync(new URL('../src/adventure-hud.css',import.meta.url),'utf8');
 assert.match(css,/\.residential-open,\.settings-toggle/);
 assert.match(css,/\.exploration-hud \{display:none!important;\}/);
 assert.match(css,/width:108px;height:108px/);
 assert.match(css,/\.isla-hud-interact:disabled \{/);
 assert.match(css,/visibility:hidden/);
});

import { bearing, practiceHealth } from '../src/explorer-state.ts';
test('compass points along and across the camera-relative movement axes',()=>{
 for (const a of [0,Math.PI/2,Math.PI,3.3]) {
   assert.ok(Math.abs(bearing(-Math.cos(a),-Math.sin(a),a))<1e-6);
   assert.ok(Math.abs(bearing(Math.sin(a),-Math.cos(a),a)-90)<1e-6);
 }
});
test('practice health validates saves, respects shields and recovers only while resting',()=>{
 const changes=[],hp=practiceHealth(5,h=>changes.push(h));
 assert.equal(practiceHealth(-2,()=>{}).hp,100);
 assert.ok(hp.strike(false)); assert.equal(hp.strike(true),false);
 hp.recover(4,true); hp.recover(1,false); hp.recover(1,true);
 assert.equal(hp.hp,0);
 hp.recover(4,true); assert.ok(hp.strike(true));
 assert.deepEqual(changes,[0,5,3]);
});
test('only consume owned food while hurt and cap HP at 100',()=>{
 const hp=practiceHealth(70,()=>{});
 let n=1;
 const use=()=>{n--;return true;};
 assert.equal(hp.eat('Bibingka',()=>false),false);
 assert.equal(hp.hp,70);
 assert.ok(hp.eat('Herbal tea',use));
 assert.equal(hp.hp,100);
 assert.equal(hp.eat('Bibingka',use),false);
 assert.equal(n,0);
});

test('landscape action bar keeps all eight field commands in order',()=>{
  const source=readFileSync(new URL('../src/adventure-hud.ts',import.meta.url),'utf8');
  const bar=source.split('<nav class="isla-hud-menu"')[1].split('</nav>')[0];
  assert.deepEqual([...bar.matchAll(/data-shortcut="(\w+)"/g)].map(m=>m[1]),
    ['slash','cleave','guard','dash','eat','pet','bag','map']);
});
