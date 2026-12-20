import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexBuffer } from '@babylonjs/core';

type Role='balut'|'taho'|'ice cream'|'priest'|'nun'|'sakristan';
type Walker={root:TransformNode;role:Role;origin:Vector3;radius:number;speed:number;phase:number;index:number;heading:number;arms:TransformNode[];feet:TransformNode[]};
const DUBAI_TZ='Asia/Dubai';
const clockFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:DUBAI_TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function dubaiClock(now:Date){
  const parts=clockFormatter.formatToParts(now);
  return {hour:Number(parts.find(p=>p.type==='hour')?.value),minute:Number(parts.find(p=>p.type==='minute')?.value)};
}
/** Original, rounded human NPCs; no copied faces or proprietary characters. */
export function createRoamingVillagers(scene:Scene,player:{position:Vector3}){
  const paint=(name:string,hex:string)=>{const m=new StandardMaterial('npc '+name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();return m;};
  const skin=[paint('warm skin','#dba67e'),paint('medium skin','#ba805c'),paint('light skin','#e4b797')];
  const hair=paint('hair','#372b29'),white=paint('white habit','#eee9dd'),black=paint('black habit','#343b45');
  const eyes=paint('soft espresso eyes','#322d35'),
    blush=paint('warm smiling cheeks','#d48d8c'),
    smile=paint('subtle smile','#955f5c'),
    straw=paint('handwoven vendor straw','#e6c080'),
    hatBand=paint('vendor hat band','#b87e5d');
  const roles:Role[]=['balut','taho','ice cream','priest','nun','sakristan'];
  const outfits=[paint('balut red','#ba674a'),paint('taho amber','#d2a25c'),paint('ice cream mint','#75b9ac'),paint('priest ivory','#f3ede2'),black,paint('sakristan red','#a94f55')];
  const islands=[
    {x:0,z:0,r:36},{x:0,z:205,r:32},{x:176,z:115,r:31},
    {x:176,z:-115,r:32},{x:100,z:-205,r:31},{x:-176,z:-115,r:34},{x:-176,z:115,r:32}
  ];
  const walkers:Walker[]=[];
  const matte=paint('painted villagers','#ffffff');
  const brass=paint('warm woven trim','#ffce72'),denim=paint('indigo shorts','#31556b');
  // Bake the costume and expression into a single vertex-painted surface.
  // Arms and feet keep their own shoulder and hip pivots for walking.
  function batch(parts:Mesh[],parent:TransformNode,name:string){
    for(const part of parts){
      const color=(part.material as StandardMaterial).diffuseColor;
      const colors=new Float32Array(part.getTotalVertices()*4);
      for(let i=0;i<colors.length;i+=4){
        colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;colors[i+3]=1;
      }
      part.setVerticesData(VertexBuffer.ColorKind,colors);
      part.material=matte;
    }
    const merged=Mesh.MergeMeshes(parts,true,true);
    if(merged){
      merged.name='npc '+name;merged.parent=parent;merged.material=matte;
      merged.useVertexColors=true;merged.isPickable=false;merged.checkCollisions=false;
    }
  }
  function make(role:Role,x:number,z:number,index:number,radius:number){
    const root=new TransformNode('npc '+role+' '+index,scene);
    const first=scene.meshes.length;
    const mesh=(name:string,diameter:number,y:number,material:StandardMaterial)=>{
      const m=MeshBuilder.CreateSphere('npc '+role+' '+name+' '+index,{diameter,segments:6},scene);
      m.position.y=y;m.material=material;m.parent=root;m.isPickable=false;m.checkCollisions=false;return m;
    };
    const cloth=outfits[roles.indexOf(role)],complexion=skin[index%skin.length];
    const clergy=role==='priest'||role==='nun'||role==='sakristan';
    const robe=MeshBuilder.CreateLathe('npc tailored rounded torso',{
      shape:(clergy?[[0,.24],[.57,.24],[.69,.32],[.61,.83],[.57,1.26],[.5,1.43],[.28,1.57],[0,1.58]]:
        [[0,.4],[.41,.41],[.6,.54],[.68,.76],[.665,1.12],[.57,1.37],[.32,1.56],[0,1.58]])
        .map(([r,h])=>new Vector3(r,h,0)),tessellation:20,sideOrientation:Mesh.DOUBLESIDE
    },scene);
    robe.scaling.z=.86;robe.parent=root;robe.material=cloth;
    if(!clergy)mesh('shorts',1,.57,denim).scaling.set(1.12,.62,.85);
    const collar=mesh('collar',.85,1.51,clergy?white:brass);
    collar.scaling.set(1.15,.39,1.03);collar.position.z=-.09;
    const head=mesh('face',1.42,2.06,complexion);
    head.scaling.set(1.04,.91,.905);
    const cap=mesh('rounded hair or veil',1.54,2.21,role==='nun'?black:hair);
    cap.position.z=.14;cap.scaling.set(1,.88,.83);
    const arms:TransformNode[]=[],feet:TransformNode[]=[];
    for(const side of [-1,1]){
      const ear=mesh('ear',.295,2,complexion);
      ear.position.set(side*.695,2.00,-.005);
      const sleeve=mesh('sleeve',.43,-.24,cloth);
      sleeve.scaling.set(1.01,1.72,.98);
      const hand=mesh('hand',.35,-.59,complexion);hand.position.z=-.06;
      const arm=new TransformNode('sleeve pivot',scene);
      batch([sleeve,hand],arm,role+' rounded arm '+side);
      arm.parent=root;arm.position.set(side*.628,1.43,0);arm.rotation.z=side*.13;
      arms.push(arm);
      const leg=mesh('leg',.39,-.17,clergy?black:complexion);
      leg.scaling.y=1.56;
      const shoe=mesh('shoe',.445,-.43,black);
      shoe.position.z=-.09;shoe.scaling.set(1,.78,1.31);
      const sole=mesh('sole',.438,-.531,clergy?black:white);
      sole.position.z=-.095;sole.scaling.set(.99,.29,1.29);
      const foot=new TransformNode('hip pivot',scene);
      batch([shoe,sole,leg],foot,role+' shoe '+side);
      foot.parent=root;foot.position.set(side*.28,.685,0);feet.push(foot);
    }
    const faceZ=-.614;
    for(const side of [-1,1]){
      const eye=mesh('expressive dark eye',.18,2.088,eyes);
      eye.position.x=side*.265;eye.position.z=faceZ;
      eye.scaling.set(.88,1.34,.47);
      const glint=mesh('eye highlight',.056,2.13,white);
      glint.position.x=side*.265-.022;glint.position.z=faceZ-.067;
      const brow=mesh('arched brow',.213,2.29,hair);
      brow.position.x=side*.27;brow.position.z=-.561;
      brow.scaling.set(.97,.25,.31);brow.rotation.z=-side*.13;
      const cheek=mesh('rosy cheek',.225,1.93,blush);
      cheek.position.x=side*.425;cheek.position.z=-.509;
      cheek.scaling.set(.99,.5,.25);cheek.rotation.y=-side*.6;
      if(role!=='nun'){
        const lock=mesh('hair curl',.55,2.52,hair);
        lock.position.x=side*.32;lock.position.z=-.32;
        lock.scaling.set(1.33,.77,.83);lock.rotation.z=-side*.38;
        const temple=mesh('sideburn',.31,2.28,hair);
        temple.position.x=side*.633;temple.position.z=-.27;temple.scaling.y=1.68;
      }
    }
    const nose=mesh('sculpted round nose',.15,1.992,complexion);
    nose.position.z=-.641;nose.scaling.set(.84,.71,.66);
    const mouth=MeshBuilder.CreateTube('npc gentle friendly smile',{radius:.021,tessellation:6,
      path:[-2,-1,0,1,2].map(i=>new Vector3(i*.066,1.814+.012*i*i,-.603-.002*i*i))},scene);
    mouth.material=smile;mouth.parent=root;
    if(role==='balut'||role==='taho'||role==='ice cream'){
      const brim=MeshBuilder.CreateCylinder('npc woven vendor sunhat brim '+index,
        {diameter:2.04,height:.11,tessellation:20},scene);
      brim.position.set(0,2.626,0);brim.material=straw;brim.parent=root;
      brim.isPickable=false;brim.checkCollisions=false;
      const crown=MeshBuilder.CreateCylinder('npc woven vendor sunhat crown '+index,
        {diameterTop:1.02,diameterBottom:1.44,height:.48,tessellation:20},scene);
      crown.position.set(0,2.89,0);crown.material=straw;crown.parent=root;
      crown.isPickable=false;crown.checkCollisions=false;
      const band=MeshBuilder.CreateCylinder('npc vendor hat painted band '+index,
        {diameter:1.41,height:.102,tessellation:20},scene);
      band.position.set(0,2.746,0);band.material=cloth;band.parent=root;
      band.isPickable=false;band.checkCollisions=false;
    }
    if(role==='nun'){
      const veil=mesh('veil',1.72,2.0,black);veil.scaling.set(.99,1.13,.72);
      veil.position.z=.245;
      const wimple=mesh('white wimple',1.50,2.4,white);
      wimple.scaling.set(.96,.55,.675);wimple.position.z=-.067;
      const bib=mesh('white collar',1.13,1.52,white);
      bib.scaling.set(1,.44,.46);bib.position.z=-.276;
    }
    if(clergy){
      const chain=mesh('pendant clasp',.09,1.29,brass);chain.position.z=-.52;
      for(const axis of [0,1]){
        const cross=MeshBuilder.CreateBox('npc church pendant',{width:axis?.048:.21,height:axis?.305:.047,depth:.043},scene);
        cross.position.set(0,axis?1.08:1.13,-.535);cross.material=brass;cross.parent=root;
      }
    }
    if(role==='priest'){
      for(const side of [-1,1]){
        const stole=MeshBuilder.CreateBox('npc priest stole',{width:.18,height:1.07,depth:.17},scene);
        stole.position.set(side*.285,.919,-.444);stole.material=brass;stole.parent=root;
      }
    }
    if(role==='balut'||role==='ice cream'){
      const cargoMat=role==='ice cream'?outfits[2]:paint('basket '+index,'#a87849');
      const cargo=MeshBuilder.CreateCylinder('npc '+role+' carrying case '+index,
        {diameterTop:role==='ice cream'?.7:1.02,diameterBottom:role==='ice cream'?.8:.84,height:role==='ice cream'?1.1:.58,tessellation:14},scene);
      cargo.parent=root;cargo.position.set(0,role==='ice cream'?1.14:1.02,-.83);
      cargo.material=cargoMat;cargo.isPickable=false;cargo.checkCollisions=false;
      if(role==='balut'){
        const lid=MeshBuilder.CreateCylinder('npc balut basket lid '+index,{diameter:1.05,height:.10,tessellation:14},scene);
        lid.parent=root;lid.position.set(0,1.36,-.83);lid.material=straw;lid.isPickable=false;lid.checkCollisions=false;
      }
      if(role==='ice cream'){
        const lid=MeshBuilder.CreateSphere('npc ice cream cooler lid '+index,{diameter:.82,segments:12},scene);
        lid.parent=root;lid.position.set(0,1.73,-.83);lid.scaling.y=.24;lid.material=white;lid.isPickable=false;lid.checkCollisions=false;
      }
    }
    if(role==='taho'){
      const yoke=MeshBuilder.CreateCylinder('npc taho bamboo yoke',{diameter:.115,height:2.82,tessellation:8},scene);
      yoke.rotation.z=Math.PI/2;yoke.position.set(0,1.55,.26);yoke.material=hatBand;yoke.parent=root;
      for(const side of [-1,1]){
        for(const [diameter,height,y,m] of [[.56,.79,.67,white],[.61,.1,1.1,brass],[.052,.43,1.34,hatBand]] as const){
          const bucket=MeshBuilder.CreateCylinder('npc taho container',{diameter,height,tessellation:12},scene);
          bucket.position.set(side*1.17,y,.26);bucket.material=m;bucket.parent=root;
        }
      }
    }
    const fixed=scene.meshes.slice(first).filter((m):m is Mesh=>m instanceof Mesh&&m.parent===root);
    batch(fixed,root,role+' painted face and costume '+index);
    root.position.set(x,0,z);
    const w:Walker={root,role,origin:new Vector3(x,0,z),radius,speed:.36+index%3*.14,phase:index*2.37,index,heading:0,arms,feet};
    walkers.push(w);
    return w;
  }
  let id=0;
  // Three roaming street vendors in total, not three in every village.
  // Their routes cycle between the seven village centers.
  for(const role of ['balut','taho','ice cream'] as const){
    const island=islands[id];
    make(role,island.x+10,island.z+12,id++,27);
  }
  make('priest',0,-65,id++,5.5);
  make('nun',-18,-65,id++,7);
  make('nun',18,-65,id++,7);
  make('nun',-12,-76,id++,5);
  make('sakristan',23,-90,id++,2);
  // The villagers retain their own silhouettes, uniforms and props for
  // their entire lifetime. Only the player loads a selectable avatar.
  let elapsed=0,massActive=false;
  let nextClockCheck=0,bellTime=false;
  let lastBannerText='';
  let bellAudio:AudioContext|null=null,lastChime=-10;
  // Audio can start only after a real user gesture on mobile browsers.
  const unlockAudio=()=>{
    if(!bellAudio){try{bellAudio=new AudioContext();}catch{/* no audio device */}}
    if(bellAudio?.state==='suspended')void bellAudio.resume();
  };
  window.addEventListener('pointerdown',unlockAudio,{passive:true});
  window.addEventListener('keydown',unlockAudio);
  function ringBell(){
    if(!bellAudio||bellAudio.state!=='running')return;
    const now=bellAudio.currentTime;
    for(const [freq,volume,decay] of [[392,.09,2.4],[587.3,.045,1.8],[783.99,.025,1.4]] as const){
      const oscillator=bellAudio.createOscillator(),gain=bellAudio.createGain();
      oscillator.type='sine';oscillator.frequency.value=freq;
      gain.gain.setValueAtTime(volume,now);
      gain.gain.exponentialRampToValueAtTime(.0001,now+decay);
      oscillator.connect(gain);gain.connect(bellAudio.destination);
      oscillator.start(now);oscillator.stop(now+decay+.02);
    }
  }
  const banner=document.createElement('div');
  banner.setAttribute('role','status');
  banner.style.cssText='display:none;position:fixed;top:9%;left:50%;transform:translateX(-50%);z-index:60;background:#f9edc8;color:#493b30;padding:8px 14px;border-radius:14px;font:700 13px system-ui;pointer-events:none;text-align:center';
  banner.textContent='✝ 6:00 PM · Daily Mass at Bayanihan Basilica';
  document.body.append(banner);
  return {update(dt:number){
    elapsed+=dt;
    // Clock formatting is expensive on mobile; check once per second, not
    // every animation frame. Keep walking animation at full frame rate.
    if(elapsed>=nextClockCheck){
      nextClockCheck=elapsed+1;
      const clock=dubaiClock(new Date());
      // In-world gathering, not a livestream or a real liturgy.
      massActive=clock.hour===18&&clock.minute<30;
      bellTime=clock.hour===17&&clock.minute>=45&&clock.minute<47;
    }
    const px=player.position.x,pz=player.position.z+65;
    const nearChurch=px*px+pz*pz<48*48;
    const showBanner=(massActive||bellTime)&&nearChurch;
    const display=showBanner?'block':'none';
    if(banner.style.display!==display)banner.style.display=display;
    if(bellTime&&nearChurch&&elapsed-lastChime>4.5){ringBell();lastChime=elapsed;}
    if(showBanner){
      const message=bellTime?'🔔 5:45 PM · Sakristan ringing the church bell':'✝ 6:00 PM · Daily Mass at Bayanihan Basilica';
      if(message!==lastBannerText){banner.textContent=message;lastBannerText=message;}
    }
    for(const w of walkers){
      if(w.role==='balut'||w.role==='taho'||w.role==='ice cream'){
        const village=islands[(Math.floor(elapsed/150)+w.index)%islands.length];
        const nextX=village.x+10,nextZ=village.z+12;
        // Never visibly teleport a roaming character in front of a player.
        const vx=player.position.x-w.root.position.x,vz=player.position.z-w.root.position.z;
        const destinationX=player.position.x-nextX,destinationZ=player.position.z-nextZ;
        // Never despawn a vendor beside the player OR spawn one into view
        // at a destination village. Defer travel until both ends are unseen.
        const originUnseen=vx*vx+vz*vz>=75*75;
        const destinationUnseen=destinationX*destinationX+destinationZ*destinationZ>=75*75;
        const routeX=w.origin.x-nextX,routeZ=w.origin.z-nextZ;
        if(originUnseen&&destinationUnseen&&routeX*routeX+routeZ*routeZ>5*5){
          w.origin.set(nextX,0,nextZ);
          w.root.position.set(nextX,0,nextZ);
        }
      }
      // Keep decorative NPC meshes out of the GPU scene when far away.
      // Update their route only when nearby; re-entering range restores motion.
      const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
      const near=dx*dx+dz*dz<110*110;
      if(w.root.isEnabled()!==near)w.root.setEnabled(near);
      if(!near)continue;
      if(w.role==='sakristan'&&bellTime){
        // Ring the rope from ground level; no floating/teleporting into the belfry.
        w.root.position.set(23,0,-90);
        w.root.rotation.y=Math.PI;
        w.root.scaling.y=1+.045*Math.sin(elapsed*9);
        continue;
      }
      if(massActive&&w.role==='priest'){
        w.root.position.set(0,0,-81);w.root.rotation.y=Math.PI;
        for(const arm of w.arms){arm.rotation.x=0;arm.position.z=0;}
        for(const foot of w.feet){foot.position.z=0;foot.rotation.x=0;}
        continue;
      }
      if(w.role==='sakristan'&&!bellTime){w.root.position.set(23,0,-90);w.root.scaling.y=1;continue;}
      const t=elapsed*w.speed+w.phase;
      // Small smooth loops keep vendors on public village ground and away
      // from bridges, coastlines and the church's collision walls.
      const r=w.radius*(.48+.16*Math.sin(t*.33));
      const xx=w.origin.x+Math.cos(t)*r*.35,zz=w.origin.z+Math.sin(t)*r*.35;
      const vx=xx-w.root.position.x,vz=zz-w.root.position.z;
      w.root.position.set(xx,0,zz);
      if(vx*vx+vz*vz>.00000001){
        const target=Math.atan2(-vx,-vz);
        // Shortest-arc smoothing prevents sudden 180-degree snaps on turns.
        const delta=Math.atan2(Math.sin(target-w.root.rotation.y),Math.cos(target-w.root.rotation.y));
        w.root.rotation.y+=delta*Math.min(1,Math.max(0,dt)*7);
      }
      // Small opposing arm/foot swings make the chubby villagers visibly walk
      // rather than slide over the ground. Animation stays local to each NPC.
      const stride=Math.sin(t*13)*.37;
      w.arms[0].rotation.x=stride;w.arms[1].rotation.x=-stride;
      w.feet[0].rotation.x=-stride;w.feet[1].rotation.x=stride;
      w.root.position.y=.025*Math.abs(Math.sin(t*13));
      w.arms[0].position.z=stride*.10;w.arms[1].position.z=-stride*.10;
      // Restore the upright pose when a scheduled church activity ends.
      // Avoid accumulating scale changes between bell and walking states.
      w.root.scaling.y=1;
    }
  },isMassActive:()=>massActive};
}
