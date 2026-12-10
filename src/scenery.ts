import {
  Color3, DynamicTexture, MeshBuilder, Scene, SceneLoader,
  StandardMaterial, TransformNode, Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

/** Original Barangay Bayanihan + Dubai Creek Quarter, with CC0 Kenney GLB assets. */
export function enhanceWorld(scene: Scene): void {
  const mat = (name: string, hex: string) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.11, 0.12, 0.13);
    return m;
  };
  const bamboo = mat('bamboo', '#cba66e');
  const wood = mat('warm wood', '#925f39');
  const straw = mat('nipa roof', '#d9ba75');
  const light = mat('plaster cream', '#f8e5c6');
  const fiestaPink = mat('fiesta coral', '#e97470');
  const fiestaYellow = mat('fiesta gold', '#ffd36d');
  const fiestaBlue = mat('fiesta turquoise', '#42bdc1');
  const glass = mat('glass towers', '#5c9fb0');
  const sand = mat('Dubai sandstone', '#e8d3a2');
  const dark = mat('dark windows', '#245569');
  const black = mat('jeepney wheels', '#28323c');
  const silver = mat('silver', '#d9e5e8');

  function block(name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: StandardMaterial, collision = false) {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = material;
    mesh.checkCollisions = collision;
    return mesh;
  }
  function pole(name: string, x: number, y: number, z: number, diameter: number, height: number, material: StandardMaterial) {
    const mesh = MeshBuilder.CreateCylinder(name, { diameter, height, tessellation: 8 }, scene);
    mesh.position.set(x, y, z);
    mesh.material = material;
    return mesh;
  }
  function sign(title: string, x: number, z: number, width = 12) {
    pole(title + ' sign left', x - width * .43, 1.6, z, .2, 3.3, wood);
    pole(title + ' sign right', x + width * .43, 1.6, z, .2, 3.3, wood);
    const backing = block(title + ' signboard', x, 2.65, z, width, 2, .24, fiestaBlue);
    const textCanvas = new DynamicTexture(title + ' texture', { width: 1024, height: 180 }, scene, false);
    textCanvas.hasAlpha = true;
    textCanvas.drawText(title, null, 125, 'bold 70px Arial', '#ffffff', 'transparent', true);
    const font = new StandardMaterial(title + ' material', scene);
    font.diffuseTexture = textCanvas;
    font.emissiveColor = new Color3(.3, .3, .3);
    // One-sided readable text on BOTH faces; a single double-sided plane mirrors its back.
    font.backFaceCulling = true;
    for (const side of [1, -1]) {
      const face = MeshBuilder.CreatePlane(title + (side === 1 ? ' front text' : ' rear text'), {
        width: width - .5, height: 1.45
      }, scene);
      face.material = font;
      face.position.set(x, backing.position.y, z + side * .17);
      face.rotation.y = side === 1 ? Math.PI : 0; // Babylon planes face -Z by default.
      face.isPickable = false;
    }
  }

  // Philippine village. Elevated nipa-roof houses, bamboo railings, sari-sari market, parol ornaments.
  function kubo(x: number, z: number) {
    for (const dx of [-4.1, 4.1]) for (const dz of [-3.3, 3.3]) {
      pole('bahay kubo bamboo stilts', x + dx, 1.55, z + dz, .38, 3.1, bamboo);
    }
    block('bahay kubo raised bamboo floor', x, 3.05, z, 9.5, .38, 8, wood, true);
    block('bahay kubo walls', x, 4.7, z - .5, 8.1, 3.0, 6.1, light, true);
    const roof = MeshBuilder.CreateCylinder('bahay kubo nipa pyramid roof', {
      diameterTop: .2, diameterBottom: 14.6, height: 3.8, tessellation: 4
    }, scene);
    roof.position.set(x, 7.65, z - .5);
    roof.rotation.y = Math.PI / 4;
    roof.material = straw;
    block('bahay kubo doorway', x, 4.15, z + 2.65, 1.8, 2.1, .13, wood);
    for (const dx of [-2.3, 2.3]) block('bahay kubo sliding window', x + dx, 5.05, z + 2.65, 1.5, 1.25, .13, dark);
    for (let step = 0; step < 4; step++)
      block('bahay kubo bamboo staircase', x, .36 + step * .67, z + 6.3 - step * .72, 2.7, .2, .95, bamboo);
  }

  function parol(x: number, y: number, z: number) {
    const lamp = MeshBuilder.CreateSphere('fiesta parol', { diameter: .7, segments: 8 }, scene);
    lamp.position.set(x, y, z);
    lamp.material = fiestaYellow;
    for (let n = 0; n < 5; n++) {
      const a = n * Math.PI * 2 / 5;
      const ray = MeshBuilder.CreateCylinder('parol star ray', { diameterTop: 0, diameterBottom: .45, height: .88, tessellation: 3 }, scene);
      ray.rotation.z = -a;
      ray.position.set(x + Math.sin(a) * .48, y + Math.cos(a) * .48, z);
      ray.material = n % 2 ? fiestaPink : fiestaYellow;
    }
  }

  // Kept away from pre-existing home collision geometry.
  kubo(-56, 10);
  kubo(-56, 38);
  block('barangay fiesta plaza', -50, .07, -12, 24, .14, 15, fiestaYellow);
  block('sari-sari store wall', -57, 2.5, -28, 10, 5, 6, fiestaPink, true);
  block('sari-sari store awning', -57, 5.25, -27.6, 11.5, .35, 7.2, fiestaBlue);
  block('sari-sari counter', -57, 1.4, -23.9, 6, 1.4, .8, wood);
  sign('BARANGAY BAYANIHAN', -50, -17, 21);
  for (let i = 0; i < 8; i++) {
    const x = -62 + i * 3.4;
    parol(x, 5.8, -16);
  }

  // Fiesta-color jeepney-inspired mini bus near the barangay road.
  const bx = -18, bz = 55;
  block('jeepney vibrant body', bx, 1.15, bz, 3.3, 1.65, 6.5, fiestaBlue);
  block('jeepney passenger cabin', bx, 2.55, bz + .25, 3.0, 1.65, 5.4, fiestaYellow);
  block('jeepney roof', bx, 3.43, bz + .2, 3.5, .25, 5.9, fiestaPink);
  block('jeepney windscreen', bx, 2.5, bz - 2.58, 2.45, 1.2, .11, dark);
  block('jeepney chrome bumper', bx, .94, bz - 3.3, 3.4, .2, .35, silver);
  for (const side of [-1, 1]) for (const dz of [-2, 2.2]) {
    const wheel = MeshBuilder.CreateCylinder('jeepney wheel', { diameter: 1.05, height: .32, tessellation: 12 }, scene);
    wheel.position.set(bx + side * 1.72, .7, bz + dz);
    wheel.rotation.z = Math.PI / 2;
    wheel.material = black;
  }
  block('jeepney collision', bx, 1.5, bz, 3.6, 3, 6.4, fiestaBlue, true).isVisible = false;

  // Dubai-inspired quarter: modern glass skyline, palms, promenade, and warm sandstone.
  block('Dubai Creek promenade', 57, .07, -12, 24, .14, 68, sand);
  sign('DUBAI CREEK QUARTER', 55, -53, 22);
  // The old cylinders and flattened spheres are no longer used for palms.
  // A shared GLB source supplies recognizable leaves and trunks along the boulevard.
  const palmLocations: [number, number][] = [[65, -48], [76, -31], [66, -14], [74, 8], [62, 47]];
  async function populateBoulevardPalms() {
    try {
      const result = await SceneLoader.ImportMeshAsync('', '/models/', 'palm.glb', scene);
      const root = result.meshes[0];
      if (!root) return;
      const bounds = root.getHierarchyBoundingVectors();
      const height = Math.max(.05, bounds.max.y - bounds.min.y);
      const scale = 8.5 / height;
      root.scaling.scaleInPlace(scale);
      root.position.set(palmLocations[0][0], -bounds.min.y * scale, palmLocations[0][1]);
      root.getChildMeshes().forEach(mesh => { mesh.isPickable = false; mesh.checkCollisions = false; });
      for (let i = 1; i < palmLocations.length; i++) {
        const copy = root.clone('boulevard palm ' + i, null, false);
        if (!copy) continue;
        const variation = .9 + i * .04;
        copy.scaling.scaleInPlace(variation);
        copy.position.set(palmLocations[i][0], -bounds.min.y * scale * variation, palmLocations[i][1]);
        copy.rotation.y = i * 1.8;
      }
    } catch (error) { console.warn('Boulevard palms unavailable', error); }
  }
  // Replaced by varied Quaternius palm models in sourced-landscape.ts.
  // An original slender skyline sculpture, not a replica of a real landmark.
  for (const [height, diameter, y] of [[8, 6, 4], [7, 4.6, 11.5], [7, 3.2, 18.5], [7, 1.6, 25.5]] as const)
    pole('Creek skyline needle', 78, y, 48, diameter, height, glass);
  pole('Creek needle spire', 78, 31.4, 48, .28, 5.8, silver);

  // Replace the original primitive tree grid with shared, modeled GLB trees.
  // One source asset is loaded per species and cloned for the remaining trees.
  const grovePositions: [number, number][] = [];
  for (const x of [-73, -65, -49, -25, 25, 49, 65, 73]) {
    for (const z of [-73, -65, 65, 73]) grovePositions.push([x, z]);
  }
  // Lush central approach: keep paths and player sightlines open.
  for (const z of [-46, -20, 20, 46]) {
    grovePositions.push([-70, z], [70, z]);
  }
  // Smaller flowering trees give the arrival square a lived-in silhouette.
  const courtyardTrees: [number,number][] = [[-19,-19],[19,-19],[-19,19],[19,19],[-29,10],[29,10],[-28,-44],[27,-46]];
  grovePositions.push(...courtyardTrees);
  async function populateGrove() {
    try {
      const source = await SceneLoader.ImportMeshAsync('', '/models/', 'oak.glb', scene);
      const root = source.meshes[0];
      if (!root) return;
      const bounds = root.getHierarchyBoundingVectors();
      const actualHeight = Math.max(.05, bounds.max.y - bounds.min.y);
      const height = 8.8;
      const factor = height / actualHeight;
      root.scaling.scaleInPlace(factor);
      root.position.set(grovePositions[0][0], -bounds.min.y * factor, grovePositions[0][1]);
      root.getChildMeshes().forEach(mesh => { mesh.isPickable = false; mesh.checkCollisions = false; });
      for (let i = 1; i < grovePositions.length; i++) {
        const [x, z] = grovePositions[i];
        const copy = root.clone('grove oak ' + i, null, false);
        if (!copy) continue;
        copy.position.set(x, -bounds.min.y * factor, z);
        copy.rotation.y = (i * 2.399963229728653) % (Math.PI * 2);
        const variation = .86 + (i % 7) * .045;
        copy.scaling.scaleInPlace(variation);
        copy.position.y *= variation;
      }
    } catch (error) { console.warn('Grove asset unavailable', error); }
  }
  // Replaced by varied Quaternius tree models in sourced-landscape.ts.

  // The six family homes share a modeled source asset. The existing hidden
  // building shells retain collision, while visible procedural houses are skipped.

  async function populateFamilyHomes() {
    const locations: [number, number][] = [[-38,28],[-20,39],[20,39],[39,28],[-38,-5],[38,-5]];
    const styles = ['a','b','c','d','e','f'];
    await Promise.all(locations.map(async ([x,z],i) => {
      let source;
      try {
        source = await SceneLoader.ImportMeshAsync('', '/models/sourced/', 'kenney-home-'+styles[i]+'.glb',scene);
      } catch (error) {
        console.warn('Unique house unavailable; using legacy CC0 home', styles[i], error);
        try { source = await SceneLoader.ImportMeshAsync('', '/models/', 'family-house.glb',scene); }
        catch (fallbackError) {
          console.warn('Fallback family home unavailable', i, fallbackError); return;
        }
      }
      const root=source.meshes[0];
      if (!root) return;
      const bounds=root.getHierarchyBoundingVectors();
      const width=bounds.max.x-bounds.min.x;
      const height=bounds.max.y-bounds.min.y;
      const depth=bounds.max.z-bounds.min.z;
      if(Math.min(width,height,depth)<.001) { root.dispose(false,true); return; }
      const scale=Math.min(5.5/height,10.6/width,8.5/depth);
      root.scaling.scaleInPlace(scale);
      root.position.set(x,-bounds.min.y*scale,z);
      root.name='sourced family home '+styles[i];
      root.getChildMeshes().forEach(mesh=>{ mesh.checkCollisions=false;mesh.isPickable=false; });
    }));
  }
  void populateFamilyHomes();

  const models: [string, number, number, number, number][] = [
    ['market-stall.glb', -37, -13, 3.3, .35],
    ['oak.glb', -30, 17, 8, 0],
    ['oak.glb', -13, 45, 7.2, 0],
    ['dubai-tower-a.glb', 53, -35, 21, 0],
    ['dubai-tower-b.glb', 57, 19, 25, .3]
  ];

  const load = async (filename: string) => {
    const result = await SceneLoader.ImportMeshAsync('', '/models/', filename, scene);
    const root = result.meshes[0];
    if (!root) throw new Error('Asset has no root: ' + filename);
    return root;
  };
  async function model(filename: string, x: number, z: number, height: number, yaw: number) {
    try {
      const root = await load(filename);
      const bounds = root.getHierarchyBoundingVectors();
      const actualHeight = Math.max(.05, bounds.max.y - bounds.min.y);
      const factor = height / actualHeight;
      root.scaling.scaleInPlace(factor);
      root.position.set(x, -bounds.min.y * factor, z);
      root.rotation.y = yaw;
    } catch (error) { console.warn('Optional scenery asset not loaded', filename, error); }
  }
  void Promise.all(models.map(([f, x, z, h, a]) => model(f, x, z, h, a)));
  // Invisible geometry holds boundaries even while GLBs stream in.
  for (const [x, z, w, h] of [[53, -35, 9, 21], [57, 19, 10, 25]] as const)
    block('Dubai skyscraper collision', x, h / 2, z, w, h, w, dark, true).isVisible = false;
}
