import {
  Color3, Color4, Mesh, MeshBuilder, Scene, StandardMaterial,
  Vector3, VertexData
} from '@babylonjs/core';

/**
 * The first art-direction pass for Isla Familia. Lightweight geometry, shared
 * materials and no external runtime downloads. Everything is original art.
 * Landscape mobile browsers are the primary target.
 */
export function createWorldPolish(scene: Scene): void {
  scene.clearColor = Color4.FromHexString('#9cdcf6ff');
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = Color3.FromHexString('#bcdef0');
  scene.fogStart = 92;
  scene.fogEnd = 177;
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.exposure = 1.08;
  scene.imageProcessingConfiguration.contrast = 1.07;

  const paint = (name: string, hex: string, glow = false) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = Color3.FromHexString('#383c40').scale(.18);
    if (glow) m.emissiveColor = m.diffuseColor.scale(.45);
    return m;
  };
  const warmStone = paint('sun-warmed paving', '#e9d9bb');
  const darkStone = paint('carved plaza stone', '#b0a492');
  const coral = paint('village coral', '#e97072');
  const aqua = paint('village seafoam', '#4dbdb2');
  const yellow = paint('village sunny yellow', '#fbd26c');
  const tileBlue = paint('glazed tile blue', '#4eafbb');
  const leaf = paint('garden foliage', '#44865f');
  const bloomPink = paint('bougainvillea pink', '#f582a7');
  const bloomGold = paint('marigold petals', '#efb750');
  const white = paint('cream facade', '#f5ecd8');
  const roof = paint('terracotta gables', '#c85f46');
  const civicRoof = paint('town hall gold roof', '#be9a57');
  const wood = paint('village timber accents', '#a16b43');
  const water = paint('creek reflecting pool', '#4ca7bf', true);
  water.alpha = .8;
  const lamp = paint('glowing lantern', '#ffe3a2', true);
  const glass = paint('arabesque turquoise glass', '#85bfc6');
  const sand = paint('desert stone', '#dcb98a');

  function block(name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: StandardMaterial, solid = false) {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = material;
    mesh.checkCollisions = solid;
    return mesh;
  }
  function ball(name: string, x: number, y: number, z: number, diameter: number, material: StandardMaterial, segments = 8) {
    const sphere = MeshBuilder.CreateSphere(name, { diameter, segments }, scene);
    sphere.position.set(x, y, z);
    sphere.material = material;
    return sphere;
  }
  function post(name: string, x: number, y: number, z: number, radius: number, height: number, material: StandardMaterial) {
    const column = MeshBuilder.CreateCylinder(name, { diameter: radius * 2, height, tessellation: 8 }, scene);
    column.position.set(x, y, z);
    column.material = material;
    return column;
  }

  // Pitched roofs with proper triangular front and back faces, above the old
  // collision-safe roof caps. One new mesh per house, not an expensive prefab.
  function gable(name: string, x: number, z: number, w: number, d: number, height: number, rise: number, material: StandardMaterial) {
    const a = -(w + 1.7) / 2, b = (w + 1.7) / 2;
    const front = -(d + 1.7) / 2, back = (d + 1.7) / 2;
    const positions = [
      a, 0, front,  b, 0, front,  0, rise, front,
      a, 0, back,   b, 0, back,   0, rise, back
    ];
    const indices = [
      0, 2, 1, 3, 4, 5,
      0, 3, 5, 0, 5, 2,
      2, 5, 4, 2, 4, 1,
      0, 1, 4, 0, 4, 3
    ];
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    const mesh = new Mesh(name + ' peaked roof', scene);
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    data.normals = normals;
    data.applyToMesh(mesh);
    mesh.position.set(x, height + .55, z);
    mesh.material = material;
    material.backFaceCulling = false;
    const ridge = post(name + ' roof ridge', x, height + .55 + rise, z, .11, d + 1.75, wood);
    ridge.rotation.x = Math.PI / 2;
  }
  // The original flat roof caps remain as hidden collision geometry.
  // Rendering them beneath the gables made the buildings look boxy and caused
  // overlapping roof surfaces. Keep collision behavior, hide only their visuals.
  for (const mesh of scene.meshes) {
    if (/^(Town Hall|Marketplace|Community Hall|Family Home [1-6]) roof$/.test(mesh.name)) {
      mesh.isVisible = false;
      mesh.isPickable = false;
    }
  }
  // Town Hall was replaced by the enterable church in main.ts.
  // Never add the former solid civic frontage across its front doorway.
  // The old flat church roof was the dominant boxy silhouette in the plaza.
  // Keep the nave and doorways unchanged; replace only its visible roof.
  const oldChurchRoof = scene.getMeshByName('church vaulted roof');
  if (oldChurchRoof) {
    oldChurchRoof.isVisible = false;
    oldChurchRoof.isPickable = false;
  }
  const churchTile = paint('church warm terracotta roof tiles', '#bb6954');
  const churchGable = paint('church limestone pediment', '#f4e5ce');
  const churchRidge = paint('church copper roof ridge', '#bd9666');
  // Pitched church roof has a closed gable silhouette, not a floating flat cap.
  gable('Bayanihan Church', 0, -37, 21.4, 21.4, 8.55, 4.1, churchTile);
  // Architectural pediment on the fountain-facing facade.
  const pediment = MeshBuilder.CreateCylinder('church triangular pediment', {
    diameterTop: 0, diameterBottom: 10.8, height: 3.1, tessellation: 3
  }, scene);
  pediment.position.set(0, 9.85, -26.05);
  pediment.rotation.z = Math.PI;
  pediment.material = churchGable;
  pediment.isPickable = false;
  // Rounded entry portico frames the existing open church doorway.
  for (const x of [-3.35, 3.35]) {
    const column = MeshBuilder.CreateCylinder('church portico limestone column', {
      diameterTop: .57, diameterBottom: .72, height: 5.2, tessellation: 12
    }, scene);
    column.position.set(x, 2.65, -25.6);
    column.material = churchGable;
    column.isPickable = false;
    block('church portico stone plinth', x, .28, -25.6, 1.15, .52, 1.15, darkStone);
    block('church portico carved capital', x, 5.25, -25.6, 1.14, .35, 1.14, churchRidge);
  }
  block('church portico entablature', 0, 5.7, -25.6, 8.3, .55, 1.4, churchGable);
  // Rose-window detail sits high above the entry, away from walkable openings.
  const rose = MeshBuilder.CreateTorus('church rose window stone frame', {
    diameter: 2.4, thickness: .32, tessellation: 24
  }, scene);
  rose.position.set(0, 7.55, -26.24);
  rose.material = churchRidge;
  rose.isPickable = false;
  const roseGlass = MeshBuilder.CreateDisc('church rose window colored glass', {
    radius: 1.03, tessellation: 24
  }, scene);
  roseGlass.position.set(0, 7.55, -26.23);
  roseGlass.material = glass;
  roseGlass.isPickable = false;
  // Give existing family houses varied roof colors rather than identical red.
  const homeRoofColors = [
    '#b96956', '#638d84', '#a77b9c', '#d49a58', '#6e94a9', '#b77781'
  ];
  const familyRoofs = homeRoofColors.map((hex, i) => paint('family home ' + (i + 1) + ' roof color', hex));
  gable('Marketplace', 36, -31, 18, 13, 6, 2.8, roof);
  gable('Community Hall', -36, -31, 17, 13, 7, 2.8, civicRoof);
  for (const [i, x, z] of [[1,-38,28],[2,-20,39],[3,20,39],[4,39,28],[5,-38,-5],[6,38,-5]] as const)
    gable('Family Home ' + i, x, z, 11, 9, 5.5, 2.5, familyRoofs[i - 1]);

  // Architectural facade pass: retain solid building colliders while giving
  // each structure an articulated frontage and a more human-scale entrance.
  const facadeTrim = paint('architectural ivory trim', '#fff0d7');
  const deepWindow = paint('deep teal window glass', '#397b86');
  const windowFrame = paint('painted window frames', '#f7e9d0');
  const canopy = paint('shop striped canopy', '#db8273');
  const porchStone = paint('porch limestone', '#c9b69c');
  function frontage(name: string, x: number, z: number, width: number, depth: number,
    height: number, kind: 'civic' | 'shop' | 'home') {
    const face = z + depth / 2;
    const sill = kind === 'home' ? 2.8 : 3.1;
    // Slim horizontal courses and corner pilasters break up blank wall planes.
    for (const dx of [-width / 2 + .35, width / 2 - .35]) {
      block(name + ' facade pilaster', x + dx, height * .5, face + .13,
        .46, height - .55, .35, facadeTrim);
    }
    block(name + ' facade cornice', x, height - .42, face + .18,
      width - .7, .32, .52, facadeTrim);
    block(name + ' facade plinth', x, .32, face + .2,
      width - .6, .55, .48, porchStone);
    const windows = kind === 'home' ? [-width * .29, width * .29]
      : [-width * .34, -width * .17, width * .17, width * .34];
    for (const dx of windows) {
      if (Math.abs(dx) < 1.25) continue;
      block(name + ' inset window', x + dx, sill, face + .19,
        1.18, 1.6, .11, deepWindow);
      for (const edge of [-.65, .65]) {
        block(name + ' window vertical frame', x + dx + edge, sill,
          face + .27, .13, 1.83, .16, windowFrame);
      }
      block(name + ' window top lintel', x + dx, sill + .86,
        face + .27, 1.43, .16, .2, windowFrame);
      block(name + ' window sill', x + dx, sill - .86,
        face + .3, 1.52, .17, .34, porchStone);
      block(name + ' window mullion', x + dx, sill,
        face + .29, .10, 1.62, .12, windowFrame);
    }
    // A small raised stoop and welcoming canopy provide a readable entrance.
    block(name + ' front stoop', x, .16, face + 1.0,
      kind === 'civic' ? 4.2 : 3.2, .28, 2.2, porchStone);
    const shade = block(name + ' front entrance awning', x, 3.45, face + 1.12,
      kind === 'civic' ? 5.5 : 4.3, .2, 2.6, kind === 'shop' ? canopy : roof);
    shade.rotation.x = -.12;
    for (const dx of [-1.8, 1.8]) {
      post(name + ' porch timber column', x + dx, 1.7,
        face + 2.1, .13, 3.25, wood);
    }
  }
  // Church front and side entrances must remain unobstructed.
  frontage('Marketplace', 36, -31, 18, 13, 6, 'shop');
  frontage('Community Hall', -36, -31, 17, 13, 7, 'civic');
  for (const [i, x, z] of [[1,-38,28],[2,-20,39],[3,20,39],
    [4,39,28],[5,-38,-5],[6,38,-5]] as const)
    frontage('Family Home ' + i, x, z, 11, 9, 5.5, 'home');

  // Old rectangular plaza was visible beneath the round design.
  // Hide its surface; the new circular paving remains the walkable visual.
  for (const mesh of scene.meshes) {
    if (mesh.name === 'town square') {
      mesh.isVisible = false;
      mesh.isPickable = false;
    }
  }

  // Plaza redesign: continuous circular paving instead of disconnected floating
  // rectangular stepping stones. The fountain and its collider stay untouched.
  const plazaPaving = paint('plaza sandstone', '#d9c7a9');
  const mosaic = paint('plaza sea glass', '#69b8b5');
  const outerPlaza = MeshBuilder.CreateCylinder('round town square paving', {
    diameter: 31.5, height: .12, tessellation: 64
  }, scene);
  outerPlaza.position.y = .19;
  outerPlaza.material = plazaPaving;
  outerPlaza.isPickable = false;
  // The old 24 raised rectangular inlays looked like disconnected white
  // stepping stones from a low third-person camera. Keep the paving continuous.
  // Use two narrow, flush decorative rings instead of scattered slabs.
  for (const radius of [7.3, 13.65]) {
    const ring = MeshBuilder.CreateTorus('plaza continuous stone border', {
      diameter: radius * 2, thickness: .22, tessellation: 64
    }, scene);
    ring.position.y = .255;
    ring.material = radius < 10 ? mosaic : darkStone;
    ring.isPickable = false;
  }

  // Low organic garden beds replace four bulky square concrete boxes.
  for (const [x, z] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
    const bed = MeshBuilder.CreateCylinder('plaza rounded flowerbed', {
      diameter: 3.4, height: .34, tessellation: 16
    }, scene);
    bed.position.set(x, .38, z);
    bed.material = warmStone;
    const soil = MeshBuilder.CreateCylinder('plaza planted soil', {
      diameter: 2.95, height: .06, tessellation: 16
    }, scene);
    soil.position.set(x, .58, z);
    soil.material = leaf;
    for (let k = 0; k < 7; k++) {
      const a = k * Math.PI * 2 / 7;
      const dx = Math.cos(a) * .85;
      const dz = Math.sin(a) * .85;
      const foliage = ball('plaza flowering bush', x + dx, .94, z + dz, .95, leaf, 8);
      foliage.scaling.y = .75;
      ball('plaza flower blossom', x + dx * 1.08, 1.22, z + dz * 1.08,
        .4, k % 3 === 0 ? bloomGold : bloomPink, 8);
    }
  }
  for (const [x, z] of [[-11, 0], [11, 0], [0, -11], [0, 11]]) {
    post('plaza lantern posts', x, 1.6, z, .12, 3.1, wood);
    ball('plaza lantern lights', x, 3.18, z, .6, lamp);
  }

  // Filipino village: flower-lined paths, a sari-sari stall, colored street
  // banners and shaded benches. Keep walking lanes open.
  for (const z of [8, 19, 30, 41]) {
    for (const x of [-73, -69, -36, -32]) {
      block('barangay garden edging', x, .25, z, 1.4, .28, 1.7, wood);
      ball('barangay bougainvillea', x, .58, z, 1.13, z % 2 ? coral : bloomPink);
      ball('barangay leaves', x + .4, .44, z - .4, .75, leaf);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -71 + i * 5.5;
    const flag = MeshBuilder.CreateCylinder('fiesta pennant', {
      diameterTop: 0, diameterBottom: 1.1, height: 1.35, tessellation: 3
    }, scene);
    flag.position.set(x, 5, -19);
    flag.rotation.z = Math.PI;
    flag.material = [coral, aqua, yellow][i % 3];
  }
  for (const [x, z] of [[-72, -11], [-37, 15], [-69, 47]]) {
    block('barangay bench seat', x, .78, z, 3.1, .22, .75, wood);
    block('barangay bench back', x, 1.35, z - .36, 3.2, 1.0, .2, wood);
    for (const dx of [-1.25, 1.25])
      post('barangay bench legs', x + dx, .4, z, .12, .8, darkStone);
  }

  // Distinct Dubai promenade; the low water and shade structures add a
  // recognizable waterfront without recreating a copyrighted landmark.
  block('Dubai reflecting pool edge', 56, .15, -8, 12, .28, 17, sand);
  block('Dubai reflecting water', 56, .29, -8, 10.8, .06, 15.8, water);
  for (const [x, z] of [[48, -24], [64, -24], [48, 6], [64, 6]]) {
    post('Creek lamp post', x, 2.4, z, .18, 4.7, sand);
    ball('Creek pearl lantern', x, 4.86, z, .88, lamp);
  }
  for (const [x, z] of [[51, -46], [65, 24], [67, 39]]) {
    block('Dubai shade bench', x, .69, z, 3.8, .29, 1.25, white);
    block('Dubai shade bench back', x, 1.1, z - .5, 3.8, .8, .23, glass);
  }

  // A little height and color to outline the distant world, without costly
  // realtime shadows or extra textures.
  for (const [x, z, sx, sy, sz] of [
    [-79, -76, 20, 8, 17], [-38, -80, 27, 5, 12],
    [36, 79, 24, 6, 11], [83, -73, 18, 8, 17]
  ] as const) {
    const hill = MeshBuilder.CreateSphere('soft island horizon', { diameter: 1, segments: 12 }, scene);
    hill.position.set(x, -2.8, z);
    hill.scaling.set(sx, sy, sz);
    hill.material = x < 0 ? leaf : sand;
    hill.isPickable = false;
  }

  // Not a replacement for mobile device testing. Keep all new structures
  // non-interactive until the building and interactions milestones.
}
