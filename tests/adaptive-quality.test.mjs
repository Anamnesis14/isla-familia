import test from 'node:test';
import {createGameSettings} from '../src/game-settings.ts';
import assert from 'node:assert/strict';
test('auto resolution respects saved quality and resets on pauses', () => {
const elements=new Map();
const el=id=>{
 if (!elements.has(id)) elements.set(id,{dataset:{},style:{setProperty(){}},classList:{toggle(){}},appendChild(){},addEventListener(event,fn){this[event]=fn},querySelector:el});
 return elements.get(id)
};
let saved,now=100;
globalThis.performance={now:()=>now};
globalThis.document={documentElement:el('html'),body:el('body'),createElement:el,addEventListener(){}};
globalThis.window={addEventListener(){},devicePixelRatio:2,innerHeight:390,innerWidth:844,localStorage:{getItem:()=>null,setItem:(k,v)=>saved=JSON.parse(v)}};
const game=createGameSettings({resize(){},setHardwareScalingLevel(){}},{inputs:{attached:{}}});
function seconds(fps,seconds){
 game.adaptiveResolution();
 for(let n=0;n<fps*seconds;n++){now+=1000/fps;game.adaptiveResolution()}
}
const choice=el('#graphics-quality');
choice.value='sharp';choice.change();
seconds(10,4);
assert.equal(game.getQuality(),'sharp');
seconds(10,4);
assert.equal(game.getQuality(),'balanced');
assert.equal(saved.quality,'sharp');
seconds(10,8);
assert.equal(game.getQuality(),'battery');
assert.equal(saved.quality,'sharp');
seconds(50,20);
assert.equal(game.getQuality(),'balanced');
seconds(50,20);
assert.equal(game.getQuality(),'sharp');
choice.value='battery';choice.change();
seconds(50,24);
assert.equal(game.getQuality(),'battery');
choice.value='balanced';choice.change();
seconds(10,4);game.resetSampling();now+=30000;seconds(10,4);
assert.equal(game.getQuality(),'balanced');
});

