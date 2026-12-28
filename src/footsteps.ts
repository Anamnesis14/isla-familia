import { elevation } from './expansion-layout';
import { shoreline } from './sea-travel';
import { AbstractMesh, Ray, Scene, Vector3 } from '@babylonjs/core';

/** Keep both feet and the companion on the same walkable layer, including
 * the 28 m raised fountain plaza and both turns of the lighthouse stairs. */
export function walkingSurface(x:number,z:number,base:number) {
  if (x*x+z*z<196 && Math.abs(base-.11)<.12) return .15;
  const p={x,z};
  const y=elevation(p,base) ?? shoreline(p);
  return y!==null && Math.abs(y-base)<.6 ? y : base;
}

/** Ground surface used to pick footstep sounds and dust colors. */
export type FootSurface = 'grass' | 'stone' | 'wood' | 'sand' | 'water';

const GROUND_NAME = /terrain|plateau|lawn|grass|meadow|road|path|walk|paving|paver|plaza|square|court|sidewalk|boulevard|crossing|plazaTiles|avenue|flagstone|promenade|single mesh circular|deck|boardwalk|pier|dock|bridge|floor|platform|sand|beach|shore|coast|stair|step/i;
const NOT_GROUND = /shadow|shade|contact|dust|cloud|billboard|marker|ripple|water|fountain|bush|leaf|leaves|canopy|crown|blossom|flower|bed|mound|roof|sign|lamp|post|trunk|bark|blade|tuft|wall|fence|rail|counter|table|bench|stall|cart|banca|boat/i;
const SAND_NAME = /sand|beach|shore|coast/i;
const WOOD_NAME = /deck|boardwalk|pier|dock|bridge|floor|kubo|bamboo|narra|platform/i;
const STONE_NAME = /road|path|walk|paving|paver|plaza|square|court|sidewalk|boulevard|crossing|plazaTiles|avenue|flagstone|promenade|single mesh circular|stair|step|terrain:/i;

/** Classify the mesh under the explorer with one short downward ray per step.
 * The ray uses a name predicate so it also reaches non-pickable ground meshes. */
export function createFootstepSurface(scene: Scene) {
  const ray = new Ray(Vector3.Zero(), new Vector3(0, -1, 0), 8);
  const ground = (mesh: AbstractMesh) =>
    mesh.isEnabled() && mesh.isVisible && mesh.getTotalVertices() > 0 &&
    GROUND_NAME.test(mesh.name) && !NOT_GROUND.test(mesh.name);
  const classify = (name: string): FootSurface =>
    SAND_NAME.test(name) ? 'sand' :
    WOOD_NAME.test(name) ? 'wood' :
    STONE_NAME.test(name) ? 'stone' : 'grass';
  return {
    at(x: number, y: number, z: number): FootSurface {
      try {
        ray.origin.set(x, y + 1.4, z);
        ray.direction.set(0, -1, 0);
        const hit = scene.pickWithRay(ray, ground);
        if (hit?.hit && hit.pickedMesh) return classify(hit.pickedMesh.name);
      } catch { /* Surface lookups are optional. */ }
      return 'grass';
    }
  };
}
