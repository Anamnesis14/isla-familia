import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

test('superseded character geometry stays out of the mobile bundle',()=>{
  for(const id of ['explorer','male','female']) {
    assert.equal(existsSync(join(process.cwd(),'public','models','avatar-'+id+'.glb')),false);
  }
});

for (const filename of ['avatar-skater.glb', 'avatar-skater-female.glb']) {
  test(filename + ' has valid skeletal idle, walk and run clips', () => {
    const file = join(process.cwd(), 'public', 'models', filename);
    const binary = readFileSync(file);
    assert.equal(binary.toString('ascii', 0, 4), 'glTF');
    assert.equal(binary.readUInt32LE(4), 2);
    assert.equal(binary.readUInt32LE(8), binary.length);
    assert.ok(statSync(file).size < 800_000, 'mobile character should be below 800KB');
    assert.equal(binary.toString('ascii', 16, 20), 'JSON');
    const length = binary.readUInt32LE(12);
    const content = JSON.parse(binary.subarray(20, 20 + length).toString('utf8'));
    assert.equal(content.asset.version, '2.0');
    assert.ok(content.meshes?.length > 0 && content.skins?.length > 0);
    for(const side of ['Left','Right']) for(const joint of ['Arm','ForeArm','Hand','UpLeg','Leg','Foot']){
      assert.ok(content.nodes.some(n=>n.name===side+joint),'missing retarget joint '+side+joint);
    }
    for (const name of ['idle', 'walk', 'run']) {
      assert.ok(content.animations?.some(a => a.name.toLowerCase() === name && a.channels?.length > 0),
        'animation missing: ' + name);
    }
  });
}
