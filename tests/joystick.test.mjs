import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStick } from '../src/joystick-math.ts';
import { groundCruise, WALK_SPEED, RUN_SPEED } from '../src/locomotion.ts';

test('centered stick and small touches mean stopped and not running', () => {
  assert.deepEqual(resolveStick(0, 0, 150), { x: 0, y: 0, knobX: 0, knobY: 0, running: false, runIntensity: 0 });
  assert.equal(resolveStick(4, 0, 150).x,0);
});

test('inner ring gives gradual walking, no running', () => {
  const m = resolveStick(12, -10, 150);
  assert.equal(m.running, false);
  assert.ok(m.x > 0 && m.y < 0);
  assert.ok(Math.hypot(m.x, m.y) < 1);
  assert.equal(resolveStick(45,0,150).x,1);
});

test('every point inside the visible rim stays walking, including diagonal touches and both phone sizes', () => {
  for(const width of [126,150,180]){
    for(const radius of [.30,.40,.47,.49,.499])
      for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI]){
        const m=resolveStick(width*radius*Math.cos(angle),width*radius*Math.sin(angle),width);
        assert.equal(m.running,false);
        assert.equal(m.runIntensity,0);
        assert.equal(groundCruise(m.runIntensity),WALK_SPEED);
      }
  }
});

test('beyond the outer rim starts a jog and pushing farther smoothly reaches full running speed',()=>{
  for(const width of [126,150,180]){
    const border=resolveStick(width*.501,0,width),mid=resolveStick(width*.55,0,width),full=resolveStick(width*.60,0,width);
    assert.ok(border.running&&mid.running&&full.running);
    assert.equal(border.x,1);
    assert.ok(groundCruise(border.runIntensity)>WALK_SPEED&&groundCruise(border.runIntensity)<RUN_SPEED);
    assert.ok(mid.runIntensity>border.runIntensity&&mid.runIntensity<1);
    assert.equal(full.runIntensity,1);
    assert.equal(groundCruise(full.runIntensity),RUN_SPEED);
  }
});

test('moving outside the circle remains capped to joystick travel', () => {
  const m = resolveStick(-500, 500, 150);
  assert.equal(m.running, true);
  assert.ok(Math.abs(Math.hypot(m.x, m.y) - 1) < 0.00001);
  assert.ok(Math.hypot(m.knobX, m.knobY) <= 150 * 0.43 + 0.001);
});

test('run hysteresis holds through small finger fluctuations at the outer rim', () => {
  assert.equal(resolveStick(73, 0, 150, false).running, false);
  assert.equal(resolveStick(76, 0, 150, false).running, true);
  assert.equal(resolveStick(73, 0, 150, true).running, true);
  assert.equal(resolveStick(69, 0, 150, true).running, false);
});

test('invalid coordinates do not move or run', () => {
  assert.equal(resolveStick(Infinity, 1, 150).running, false);
  assert.equal(resolveStick(20, 10, -100).x, 0);
});

test('pointer capture is released on cancel, modal reset and viewport resize without stuck movement', async () => {
  // Exercise the real MobileControls event handlers, not a second input implementation.
  const { MobileControls } = await import('../src/mobile-controls.ts');
  const previousDocument = globalThis.document, previousWindow = globalThis.window;
  const base = new EventTarget(), knob = {style:{}}, pointers = new Set(), classes = new Set();
  base.getBoundingClientRect = () => ({left:0,top:0,width:100,height:100});
  base.classList = { toggle(name,on) { if(on)classes.add(name);else classes.delete(name); }, remove(name) { classes.delete(name); } };
  base.setPointerCapture = id => pointers.add(id);
  base.hasPointerCapture = id => pointers.has(id);
  base.releasePointerCapture = id => {
    pointers.delete(id);
    const event = new Event('lostpointercapture');Object.defineProperty(event,'pointerId',{value:id});base.dispatchEvent(event);
  };
  const root = {innerHTML:'',querySelector(sel){return sel==='.stick-base'?base:knob;}};
  const doc = new EventTarget();doc.body={appendChild(){}};doc.createElement=()=>root;
  const win = new EventTarget();globalThis.document=doc;globalThis.window=win;
  const fire = (name,pointerId,x,y,button=0,pointerType='touch') => {
    const event=new Event(name,{cancelable:true});
    Object.assign(event,{pointerId,clientX:x,clientY:y,button,pointerType});
    base.dispatchEvent(event);
  };
  try {
    const controls = new MobileControls();
    fire('pointerdown',1,50,50);
    fire('pointermove',1,96,50);assert.equal(controls.isRunning(),false);
    fire('pointermove',1,112,50);assert.equal(controls.isRunning(),true);assert.ok(pointers.has(1));
    // UI modal calls reset while the pointer is still down.
    controls.reset();assert.equal(pointers.size,0);assert.deepEqual(controls.getMovement(),{x:0,y:0});
    assert.equal(controls.isRunning(),false);assert.equal(knob.style.transform,'translate(0px,0px)');
    fire('pointermove',1,112,50);assert.equal(controls.isRunning(),false);
    // The next touch can start immediately.
    fire('pointerdown',2,50,50);fire('pointermove',2,112,50);assert.ok(classes.has('running'));
    win.dispatchEvent(new Event('resize'));assert.equal(pointers.size,0);assert.equal(controls.getRunIntensity(),0);
    fire('pointerdown',3,50,50);fire('pointermove',3,112,50);fire('pointercancel',3,112,50);
    assert.equal(pointers.size,0);assert.equal(controls.isRunning(),false);
    fire('pointerdown',4,50,50,2,'mouse');assert.equal(pointers.size,0);
  } finally {
    if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
    if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
  }
});
