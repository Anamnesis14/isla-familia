import { Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';

// Dimensions are relative to Fishing Village. Sharing the deck rectangles
// prevents rendering a walkway that stops at the old 48 m movement radius.
export const HARBOR = [
  {name:'fishing pier',u:0,start:24.5,end:71,width:7},
  {name:'fishing edge platform shore gangway',u:12,start:31,end:60,width:4},
  {name:'fishing edge angling platform',u:12,start:60,end:70,width:12}
] as const;

export function onFishingDeck(u:number,v:number):boolean {
  return HARBOR.some(deck=>Math.abs(u-deck.u)<=deck.width/2-.48 &&
    v>=deck.start && v<=deck.end-(deck.name.endsWith('gangway')?0:.48));
}

export const MOORINGS = [
  {u:-11,v:68,angle:-.24}, {u:0,v:79,angle:.17}, {u:26,v:68,angle:-.36},
  {u:-29,v:78,angle:.6}, {u:42,v:104,angle:-.48}
] as const;
export const SEA_LEVEL=-1.55;

type Paint=Record<'skyBlue'|'flowers'|'mint'|'golden'|'cream'|'rails'|'timber'|'teal',StandardMaterial>;

/** Original double-outrigger bancas. The gunwales, deck and topsides
 * share a sheer line. All parts are built in boat space and batched by paint.
 */
export function buildBancas(scene:Scene,parent:TransformNode,x:number,z:number,paint:Paint,indices?:number[]){
  const boats:TransformNode[]=[];
  const {skyBlue,flowers,mint,golden,cream,rails,timber,teal}=paint;
  for(const [index,mooring] of MOORINGS.entries()){
    if(indices&&!indices.includes(index))continue;
    const offshore=index>=3;
    const hullColor=[skyBlue,flowers,mint,golden,teal][index];
    const root=new TransformNode('moored banca '+index,scene);
    boats.push(root);
    root.parent=parent;root.position.set(x+mooring.u,SEA_LEVEL,z+mooring.v);
    root.rotation.y=mooring.angle;
    if(offshore)root.scaling.setAll(1.13);
    function finish(mesh:Mesh,m:StandardMaterial){
      mesh.parent=root;mesh.material=m;mesh.isPickable=false;mesh.checkCollisions=false;
      return mesh;
    }
    function timberwork(name:string,w:number,h:number,d:number,u:number,y:number,v:number,m:StandardMaterial){
      const mesh=finish(MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene),m);
      mesh.position.set(u,y,v);return mesh;
    }
    function pole(name:string,path:Vector3[],radius:number,m:StandardMaterial){
      finish(MeshBuilder.CreateTube(name,{path,radius,tessellation:7,cap:Mesh.CAP_ALL},scene),m);
    }
    // Each transverse station has an open top, a folded chine, and a deep
    // keel. The bow curves up above the water, with a lower stern for boarding.
    const sections=Array.from({length:17},(_,i)=>{
      const t=i/8-1;
      return {u:6*t,beam:.045+1.17*(1-Math.pow(Math.abs(t),2.55)),
        lift:(t>0?.95:.58)*t**4};
    });
    const rail=(side:number,dy=0,width=1)=>sections.map(({u,beam,lift})=>
      new Vector3(u,.83+lift+dy,side*beam*width));
    const skin=(name:string,paths:Vector3[][],m:StandardMaterial)=>
      finish(MeshBuilder.CreateRibbon(name,{pathArray:paths,sideOrientation:Mesh.DOUBLESIDE},scene),m);
    const chine=(side:number)=>sections.map(({u,beam,lift})=>
      new Vector3(u,.08+lift*1.28,side*beam*.83));
    const keel=sections.map(({u,lift})=>new Vector3(u,-.64+lift*1.68,0));
    skin('fishing ocean excursion banca continuous hull',
      [rail(-1),chine(-1),keel,chine(1),rail(1)],hullColor);
    skin('banca recessed timber cockpit',[rail(-1,-.55,.88),rail(1,-.55,.88)],timber);
    for(const side of [-1,1]){
      pole('fishing excursion raised painted gunwale',rail(side),.092,cream);
      pole('banca contrasting sheer stripe',rail(side,-.21,.96),.049,golden);
      const floatZ=4.05*side;
      // Both bamboo floats touch the water at rest. Each crossbeam runs
      // all the way down to its matching float, including the curved knees.
      pole('banca bamboo outrigger float',[-4.7,-4,-3,3,4,4.7].map(u=>
        new Vector3(u,.065+.12*Math.max(0,Math.abs(u)-3)**2,floatZ)),.16,golden);
      for(const u of [-2.65,2.65]){
        pole('fishing excursion outrigger connector',[
          new Vector3(u,1.04,2.95*side),new Vector3(u,.97,3.55*side),
          new Vector3(u,.58,3.88*side),new Vector3(u,.1,floatZ)
        ],.10,timber);
        timberwork('banca hand-tied collar',.3,.22,.25,u,1,side*1.2,rails);
      }
    }
    for(const u of [-2.65,2.65])
      pole('fishing bamboo banca outrigger crossbeam',[new Vector3(u,1.04,-3),new Vector3(u,1.04,3)],.105,timber);
    for(const u of [-3.5,-1.4,1.4,3.5])
      timberwork('fishing excursion banca passenger bench',.58,.14,Math.abs(u)>3?1.77:2.2,u,.78,0,cream);
    // Fitted fore and aft decks close the tapered ends of the canoe.
    for(const sign of [-1,1]){
      const end=(path:Vector3[])=>sign===1?path.slice(-4):path.slice(0,4);
      skin('banca painted end deck',[end(rail(-1)),end(rail(1))],hullColor);
      const stem=sections[sign===1?16:0];
      pole('banca curved stem cap',[new Vector3(stem.u,-.64+stem.lift*1.68,0),
        new Vector3(stem.u,.95+stem.lift,0)],.095,rails);
    }
    if(index===1||offshore){
      for(const u of [-2.65,2.65])for(const side of [-1,1])
        timberwork('banca awning uprights',.11,2.12,.11,u,2.05,side,rails);
      for(let k=0;k<7;k++){
        const edge=(u:number)=>[-1.55,-1,0,1,1.55].map(v=>new Vector3(u,3.36-.26*v*v,v));
        skin('banca striped canvas shade',[edge(-3+k*6/7),edge(-3+(k+1)*6/7)],k%2?cream:hullColor);
      }
    }
  }
  return boats;
}
