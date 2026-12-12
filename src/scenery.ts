import {
  Color3, DynamicTexture, Mesh, MeshBuilder, Scene, SceneLoader,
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
  const palmGreen = mat('palm green', '#368d65');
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
    font.backFaceCulling = false;
    const front = MeshBuilder.CreatePlane(title + ' text', { width: width - .5, height: 1.45 }, scene);
    front.material = font;
    front.position.set(x, backing.position.y, z + .17);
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
  for (const [x, z] of [[65, -48], [76, -31], [66, -14], [74, 8], [62, 47]]) {
    pole('Dubai boulevard palm', x, 3.2, z, .65, 6.4, bamboo);
    // Distinct arching palm fronds instead of a flattened green sphere.
    // Each frond is a lightweight tapered mesh, with no additional textures.
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      const length = 3.6 + (i % 3) * .3;
      const tipX = x + Math.cos(angle) * length;
      const tipZ = z + Math.sin(angle) * length;
      const crown = MeshBuilder.CreateRibbon('Dubai palm frond', {
        pathArray: [
          [
            new Vector3(x, 7.25, z),
            new Vector3(x + Math.cos(angle) * length * .45, 7.75, z + Math.sin(angle) * length * .45),
            new Vector3(tipX, 5.85, tipZ)
          ],
          [
            new Vector3(x, 7.25, z),
            new Vector3(x + Math.cos(angle) * length * .45 - Math.sin(angle) * .55, 7.62, z + Math.sin(angle) * length * .45 + Math.cos(angle) * .55),
            new Vector3(tipX, 5.85, tipZ)
          ]
        ],
        sideOrientation: Mesh.DOUBLESIDE
      }, scene);
      crown.material = palmGreen;
      crown.isPickable = false;
    }
  }
  // The old 34-metre stack of cylinders dominated the skyline and read as
  // unfinished placeholder art. Use a small waterfront pavilion instead.
  const pavilionX = 78, pavilionZ = 48;
  const pavilionBase = block('Creek pavilion stone terrace', pavilionX, .2, pavilionZ, 11, .4, 9, sand);
  pavilionBase.isPickable = false;
  for (const dx of [-4, 4]) for (const dz of [-3, 3]) {
    pole('Creek pavilion timber support', pavilionX + dx, 2.65, pavilionZ + dz, .42, 5.1, wood);
  }
  const pavilionRoof = MeshBuilder.CreateCylinder('Creek pavilion hipped roof', {
    diameterTop: .2, diameterBottom: 14, height: 3, tessellation: 4
  }, scene);
  pavilionRoof.position.set(pavilionX, 6.35, pavilionZ);
  pavilionRoof.rotation.y = Math.PI / 4;
  pavilionRoof.material = straw;
  pavilionRoof.isPickable = false;
  for (const dx of [-2.6, 2.6]) {
    block('Creek pavilion bench', pavilionX + dx, .75, pavilionZ, 1.7, .35, 5, wood);
  }

  // Kenney-licensed GLB architecture replaces the six placeholder box houses.
  // Keep primitive walls as invisible colliders; hide them only when a model
  // successfully loads, so an unavailable asset falls back to playable art.
  const models: [string, number, number, number, number, number?][] = [
    // Replace the flat, oversized civic box with a real pitched-roof GLB.
    // Retain the original Town Hall meshes invisibly for safe player collision.
    ['family-house.glb', 0, -37, 11.8, 0, 0],
    ['family-house.glb', -38, 28, 7.7, 0, 1],
    ['family-house.glb', -20, 39, 7.7, -.12, 2],
    ['family-house.glb', 20, 39, 7.7, .11, 3],
    ['family-house.glb', 39, 28, 7.7, .16, 4],
    ['family-house.glb', -38, -5, 7.7, -.08, 5],
    ['family-house.glb', 38, -5, 7.7, .10, 6],
    ['market-stall.glb', -37, -13, 3.3, .35],
    ['oak.glb', -30, 17, 8, 0],
    ['oak.glb', -13, 45, 7.2, 0],
    ['palm.glb', 70, -12, 8.5, .3],
    ['palm.glb', 69, 34, 9, -.2],
    // Reserve skyline towers for a future authored architectural asset pass.
  ];

  // Share a single download/parse per GLB, then clone static scenery meshes.
  // Previously each oak and palm downloaded and parsed the same file twice.
  const cache = new Map<string, Promise<import('@babylonjs/core').AbstractMesh>>();
  const load = (filename: string) => {
    let pending = cache.get(filename);
    if (!pending) {
      pending = SceneLoader.ImportMeshAsync('', '/models/', filename, scene).then(result => {
        const root = result.meshes[0];
        if (!root) throw new Error('Asset has no root: ' + filename);
        // Keep the original as an invisible prototype; only clones render.
        root.setEnabled(false);
        return root;
      });
      cache.set(filename, pending);
    }
    return pending;
  };
  async function model(filename: string, x: number, z: number, height: number, yaw: number, homeNumber?: number) {
    try {
      const prototype = await load(filename);
      if (scene.isDisposed) return;
      const root = prototype.clone(filename + ' scenery instance', null, false);
      if (!root) throw new Error('Could not instantiate scenery: ' + filename);
      root.setEnabled(true);
      const bounds = root.getHierarchyBoundingVectors();
      const actualHeight = Math.max(.05, bounds.max.y - bounds.min.y);
      const factor = height / actualHeight;
      root.scaling.scaleInPlace(factor);
      root.position.set(x, -bounds.min.y * factor, z);
      root.rotation.y = yaw;
      root.getChildMeshes().forEach(mesh => {
        mesh.isPickable = false;
        mesh.checkCollisions = false;
      });
      if (homeNumber !== undefined) {
        const prefix = homeNumber === 0 ? 'Town Hall ' : 'Family Home ' + homeNumber + ' ';
        for (const mesh of scene.meshes) {
          if (!mesh.name.startsWith(prefix)) continue;
          mesh.isVisible = false;
          mesh.isPickable = false;
          // Existing walls and hidden roof caps remain collision surfaces.
        }
      }
    } catch (error) { console.warn('Optional scenery asset not loaded', filename, error); }
  }
  void Promise.all(models.map(([f, x, z, h, a, home]) => model(f, x, z, h, a, home)));
}
