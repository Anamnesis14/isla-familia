import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial } from '@babylonjs/core';

/**
 * V1.1 cozy approach: twelve flower areas (eight approach beds plus four existing fountain planters) made with shared mesh instances.
 * Everything stays decorative, collision-free and local to avoid network, physics
 * and per-plant draw-call costs on landscape mobile browsers.
 */
export function addPlazaBlooms(scene: Scene): void {
  const makeMaterial = (name: string, color: string) => {
    const m = new StandardMaterial('plaza blooms ' + name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = Color3.FromHexString('#353535').scale(.06);
    return m;
  };
  const earth = makeMaterial('mulch', '#907454');
  const deepLeaf = makeMaterial('deep leaves', '#397a54');
  const mintLeaf = makeMaterial('mint leaves', '#81b977');
  const pink = makeMaterial('pink petals', '#f7a2bf');
  const peach = makeMaterial('peach petals', '#ffbf95');
  const lavender = makeMaterial('lavender petals', '#c8b6ed');
  const gold = makeMaterial('golden flower centers', '#ffe3a1');
  const sphere = (name: string, mat: StandardMaterial, segments = 8) => {
    const mesh = MeshBuilder.CreateSphere(name, {diameter: 1, segments}, scene);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    return mesh;
  };
  const soilMaster = MeshBuilder.CreateCylinder('plaza bloom soil master', {diameter: 1, height: 1, tessellation: 16}, scene);
  soilMaster.material = earth;
  soilMaster.isPickable = false;
  soilMaster.checkCollisions = false;
  const leaves = [sphere('plaza deep leaf master', deepLeaf), sphere('plaza mint leaf master', mintLeaf)];
  const petals = [sphere('plaza pink petal master', pink, 7), sphere('plaza peach petal master', peach, 7), sphere('plaza lavender petal master', lavender, 7)];
  const centers = sphere('plaza flower center master', gold, 7);
  const used = new Set<Mesh>();
  let instanceId = 0;
  const stamp = (master: Mesh, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = used.has(master) ? master.createInstance('plaza bloom instance ' + (++instanceId)) : master;
    used.add(master);
    mesh.position.set(x, y, z);
    mesh.scaling.set(sx, sy, sz);
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    return mesh;
  };

  // Keep a clear walking lane from the entry arch to the fountain, and avoid
  // existing garden plots and the houses' invisible collision boundaries.
  const patches: readonly [number,number,number][] = [
    [-12,25,0],[12,25,0],[-18,20,0],[18,20,0],
    [-16,31,0],[16,31,0],[-24,7,0],[24,7,0],
    [-12,-12,.84],[12,-12,.84],[-12,12,.84],[12,12,.84]
  ];
  patches.forEach(([x,z,baseY], index) => {
    // The fountain's four raised planters already contain soil; only add flowers.
    if (baseY === 0) stamp(soilMaster,x,.12,z,4.1,.18,2.8);
    for (let i=0;i<3;i++) {
      const dx=(i-1)*.97;
      const offset=(index+i)%2 ? .28:-.25;
      stamp(leaves[(index+i)%2],x+dx,.53+baseY,z+offset,1.34,.8,1.17);
      const tone=petals[(index+i)%petals.length];
      const cx=x+dx, cz=z+offset;
      for(let p=0;p<5;p++) {
        const a=p*Math.PI*2/5;
        stamp(tone,cx+Math.cos(a)*.3,1.06+baseY,cz+Math.sin(a)*.3,.38,.2,.47);
      }
      stamp(centers,cx,1.16+baseY,cz,.22,.19,.22);
    }
  });
  scene.metadata={...(scene.metadata||{}),cozyBloomPatches:patches.length,cozyBloomInstances:instanceId};
}
