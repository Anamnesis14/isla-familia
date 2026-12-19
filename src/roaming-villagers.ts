import { Color3, MeshBuilder, Scene, SceneLoader, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

type Role='balut'|'taho'|'ice cream'|'priest'|'nun'|'sakristan';
type Walker={root:TransformNode;role:Role;origin:Vector3;radius:number;speed:number;phase:number;index:number;heading:number;arms:ReturnType<typeof MeshBuilder.CreateSphere>[];feet:ReturnType<typeof MeshBuilder.CreateSphere>[]};
const DUBAI_TZ='Asia/Dubai';
const clockFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:DUBAI_TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function dubaiClock(now:Date){
  const parts=clockFormatter.formatToParts(now);
  return {hour:Number(parts.find(p=>p.type==='hour')?.value),minute:Number(parts.find(p=>p.type==='minute')?.value)};
}
/** Original, rounded human NPCs; no copied faces or proprietary characters. */
export function createRoamingVillagers(scene:Scene,player:{position:Vector3}){
  const paint=(name:string,hex:string)=>{const m=new StandardMaterial('npc '+name,scene);m.diffuseColor=Color3.FromHexString(hex);return m;};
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
  function make(role:Role,x:number,z:number,index:number,radius:number){
    const root=new TransformNode('npc '+role+' '+index,scene);
    root.position.set(x,0,z);
    const mesh=(name:string,diameter:number,y:number,material:StandardMaterial)=>{
      const m=MeshBuilder.CreateSphere('npc '+role+' '+name+' '+index,{diameter,segments:10},scene);
      m.position.y=y;m.material=material;m.parent=root;m.isPickable=false;m.checkCollisions=false;return m;
    };
    const body=mesh('rounded torso',1.65,1.16,outfits[roles.indexOf(role)]);
    body.scaling.set(.75,.95,.59);
    // A tailored robe silhouette makes clergy readable from the mobile camera,
    // instead of giving every villager the same stack-of-spheres body.
    if(role==='priest'||role==='nun'||role==='sakristan'){
      body.setEnabled(false);
      const robe=MeshBuilder.CreateCylinder('npc '+role+' tailored robe '+index,
        {height:1.62,diameterTop:.86,diameterBottom:1.38,tessellation:16},scene);
      robe.parent=root;robe.position.y=.94;
      robe.material=outfits[roles.indexOf(role)];
      robe.isPickable=false;robe.checkCollisions=false;
    }
    const head=mesh('face',.92,2.27,skin[index%skin.length]);
    head.scaling.set(.95,1.04,.87);
    const cap=mesh('hair or veil',.96,2.65,role==='nun'?black:role==='priest'?white:hair);
    cap.scaling.set(1,.32,.96);
    const arms:ReturnType<typeof mesh>[]=[],feet:ReturnType<typeof mesh>[]=[];
    for(const side of [-1,1]){
      const arm=mesh('arm',.48,1.37,role==='nun'?black:outfits[roles.indexOf(role)]);
      arm.position.x=side*.76;arm.scaling.y=1.5;arms.push(arm);
      const foot=mesh('foot',.55,.34,black);foot.position.x=side*.38;foot.scaling.z=1.35;feet.push(foot);
    }
    // Render facial features on the actual visible face (the nun has a
    // foreground face panel). Rounded cheeks and highlights read at a
    // third-person mobile camera distance without realistic face copies.
    // All facial details face forward (-Z). The nun's extra face panel is
    // in front of the head, so its features must sit on that panel.
    const faceZ=role==='nun'?-.82:-.41;
    for(const side of [-1,1]){
      const eye=mesh('expressive dark eye',.16,2.33,eyes);
      eye.position.x=side*.185;eye.position.z=faceZ;
      eye.scaling.set(.78,1.15,.60);
      const glint=mesh('eye highlight',.048,2.365,white);
      glint.position.x=side*.17-.028;glint.position.z=faceZ-.064;
      const cheek=mesh('rosy cheek',.16,2.16,blush);
      cheek.position.x=side*.31;cheek.position.z=faceZ+.055;
      cheek.scaling.set(.85,.52,.40);
    }
    const nose=mesh('sculpted round nose',.16,2.235,skin[index%skin.length]);
    nose.position.z=faceZ-.02;nose.scaling.set(.76,.88,.80);
    const mouth=mesh('gentle friendly smile',.16,2.085,smile);
    mouth.position.z=faceZ-.01;mouth.scaling.set(1.20,.30,.35);
    if(role==='balut'||role==='taho'||role==='ice cream'){
      const brim=MeshBuilder.CreateCylinder('npc woven vendor sunhat brim '+index,
        {diameter:1.35,height:.11,tessellation:12},scene);
      brim.position.set(0,2.68,0);brim.material=straw;brim.parent=root;
      brim.isPickable=false;brim.checkCollisions=false;
      const crown=MeshBuilder.CreateCylinder('npc woven vendor sunhat crown '+index,
        {diameterTop:.73,diameterBottom:.84,height:.42,tessellation:12},scene);
      crown.position.set(0,2.89,0);crown.material=straw;crown.parent=root;
      crown.isPickable=false;crown.checkCollisions=false;
      const band=MeshBuilder.CreateCylinder('npc vendor hat painted band '+index,
        {diameter:.86,height:.065,tessellation:12},scene);
      band.position.set(0,2.76,0);band.material=hatBand;band.parent=root;
      band.isPickable=false;band.checkCollisions=false;
    }
    if(role==='nun'){
      // Hair/veil frames the face without covering the expression.
      const veil=mesh('veil',1.18,2.29,black);veil.scaling.set(1.02,1.20,.72);
      veil.position.z=.23;
      const face=mesh('visible face',.75,2.28,skin[index%skin.length]);face.position.z=-.43;
      const bib=mesh('white collar',.8,1.77,white);bib.scaling.set(1,.3,.7);bib.position.z=-.35;
    }
    if(role==='priest'){
      const stole=MeshBuilder.CreateBox('npc priest stole',{width:.35,height:1.25,depth:.12},scene);
      stole.position.set(0,1.32,-.62);stole.material=paint('priest stole '+index,'#c8a85d');stole.parent=root;
    }
    if(role==='balut'||role==='taho'||role==='ice cream'){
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
      if(role==='taho'){
        for(const side of [-1,1]){
          const bucket=MeshBuilder.CreateCylinder('npc taho container',{diameter:.48,height:.9,tessellation:10},scene);
          bucket.position.set(side*.91,.87,0);bucket.material=white;bucket.parent=root;
        }
      }
    }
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
  // Use bundled skinned characters, retaining procedural models if loading fails.
  for(const w of walkers){
    const file=w.role==='nun'?'avatar-skater-female.glb':'avatar-skater.glb';
    void SceneLoader.ImportMeshAsync('','/models/',file,scene).then(result=>{
      const modelRoot=result.meshes[0];
      if(!modelRoot)throw Error('Missing NPC model root');
      const bounds=modelRoot.getHierarchyBoundingVectors();
      const height=Math.max(.01,bounds.max.y-bounds.min.y);
      const factor=2.7/height;
      modelRoot.scaling.scaleInPlace(factor);
      modelRoot.position.y=-bounds.min.y*factor;
      modelRoot.parent=w.root;
      for(const mesh of modelRoot.getChildMeshes()){
        mesh.isPickable=false;mesh.checkCollisions=false;
      }
      const walk=result.animationGroups.find(g=>g.name.toLowerCase()==='walk');
      const idle=result.animationGroups.find(g=>g.name.toLowerCase()==='idle');
      result.animationGroups.forEach(g=>g.stop());
      (walk??idle)?.start(true);
      // Keep role-specific hats, baskets, coolers and priest vestments.
      // Only hide the original body geometry; do not erase NPC identity.
      const costumeParts=['woven vendor sunhat','vendor hat painted band','carrying case','basket lid','cooler lid','taho container','priest stole'];
      for(const child of w.root.getChildren()){
        if(child===modelRoot)continue;
        const keep=costumeParts.some(part=>child.name.includes(part));
        if(!keep)child.setEnabled(false);
      }
    }).catch(error=>console.warn('NPC model failed; keeping fallback',w.role,error));
  }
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
        for(const foot of w.feet)foot.position.z=0;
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
        const target=Math.atan2(vx,vz);
        // Shortest-arc smoothing prevents sudden 180-degree snaps on turns.
        const delta=Math.atan2(Math.sin(target-w.root.rotation.y),Math.cos(target-w.root.rotation.y));
        w.root.rotation.y+=delta*Math.min(1,Math.max(0,dt)*7);
      }
      // Small opposing arm/foot swings make the chubby villagers visibly walk
      // rather than slide over the ground. Animation stays local to each NPC.
      const stride=Math.sin(t*2.8)*.22;
      w.arms[0].rotation.x=stride;w.arms[1].rotation.x=-stride;
      w.feet[0].position.z=stride*.45;w.feet[1].position.z=-stride*.45;
      w.root.position.y=.025*Math.abs(Math.sin(t*2.8));
      w.arms[0].position.z=stride*.26;w.arms[1].position.z=-stride*.26;
      // Restore the upright pose when a scheduled church activity ends.
      // Avoid accumulating scale changes between bell and walking states.
      w.root.scaling.y=1;
    }
  },isMassActive:()=>massActive};
}
