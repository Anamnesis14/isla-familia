/** Local, versioned welcome tutorial; never assigns property or player rewards. */
export const GUIDE = { name: 'Aling Nena', x: -9.4, z: 74.7, radius: 3.8 } as const;
export const GUIDE_STORAGE_KEY = 'isla-familia:bayanihan-guide-v1';
export const GUIDE_STEPS = [
 {title:'Mabuhay!', body:'Welcome to Bayanihan Village, anak! I am Aling Nena, your sari-sari store keeper. Let me show you around our little island community.'},
 {title:'Find your feet', body:'Use the left joystick to walk. Move it farther out to run, and swipe the open world to look around.'},
 {title:'Meet at the fountain', body:'Walk through our village arch and follow the main road to the central fountain. It is our gathering place for friends and family.'},
 {title:'Ride the jeepney', body:'Visit a station on foot to unlock it. Then use the jeepney map to ride to a station you have already discovered.'},
 {title:'Make a home someday', body:'We have 30 vacant home plots. Open Home plots, select a number, and follow the golden marker. Building and claiming a home will come later.'},
 {title:'Explore Isla Familia', body:'Open the island map to see our six neighboring villages. For now, they are terrain previews. Enjoy Bayanihan, and come back to me anytime!'}
] as const;
export type GuideProgress = { version: 1; step: number; completed: boolean };
export function readGuideProgress(value: unknown): GuideProgress {
 if (value && typeof value === 'object') {
  const p = value as Partial<GuideProgress>;
  if (p.version === 1 && Number.isInteger(p.step) && p.step! >= 0 && p.step! < GUIDE_STEPS.length && typeof p.completed === 'boolean') {
   return {version:1,step:p.completed?GUIDE_STEPS.length-1:p.step!,completed:p.completed};
  }
 }
 return {version:1,step:0,completed:false};
}
export function nextGuideStep(p: GuideProgress): GuideProgress {
 const last = GUIDE_STEPS.length - 1;
 return {...p, step:Math.min(last,p.step+1),completed:p.completed||p.step===last};
}
export function canTalkToGuide(x:number,z:number):boolean {
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x-GUIDE.x,z-GUIDE.z)<=GUIDE.radius;
}
