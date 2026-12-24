import { ArcRotateCamera, Color3, MeshBuilder, Scene, StandardMaterial, TransformNode } from '@babylonjs/core';
import { directoryRows, guideAngle, nearestPlot, plotDistance, plotEntrance, plotNumber, PLOT_ARRIVAL_RADIUS, type HomePlot } from './bayanihan-landscape-layout';
import './residential-directory.css';

export function createResidentialDirectory(scene:Scene,camera:ArcRotateCamera,resetMovement:()=>void,economy:any=null) {
  const root=document.createElement('div');root.className='residential-ui';
  root.innerHTML=`
  <button type="button" class="residential-open" aria-expanded="false" aria-controls="residential-dialog">⌂ Home plots</button>
  <div class="residential-shade" hidden>
    <section id="residential-dialog" class="residential-dialog" role="dialog" aria-modal="true" aria-labelledby="residential-title">
      <header><div><small>BAYANIHAN VILLAGE</small><h2 id="residential-title">Home plot directory</h2></div><button type="button" class="residential-close" aria-label="Close plot directory">×</button></header>
      <p class="residential-description">30 home plots · Walk to one to visit or claim it.</p>
      <div class="residential-map" aria-label="Residential plot layout"></div>
      <div class="residential-entrance">↓ Village entrance</div>
      <div class="residential-detail" aria-live="polite">Select a plot to see its details.</div>
      <footer><button type="button" class="residential-clear">Clear guide</button><button type="button" class="residential-guide" disabled>Walk to plot</button></footer>
    </section>
  </div>
  <div class="residential-navigation" hidden><span class="residential-arrow" aria-hidden="true">↑</span><div><strong class="residential-destination"></strong><span class="residential-distance"></span></div><button type="button" class="residential-cancel" aria-label="Cancel plot guide">×</button></div>
  <div class="residential-nearby" hidden aria-live="polite"></div>`;
  document.body.appendChild(root);
  const get=<T extends HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const shade=get('.residential-shade'),open=get<HTMLButtonElement>('.residential-open'),close=get<HTMLButtonElement>('.residential-close'),map=get('.residential-map'),detail=get('.residential-detail'),guide=get<HTMLButtonElement>('.residential-guide'),clear=get<HTMLButtonElement>('.residential-clear'),hud=get('.residential-navigation'),arrow=get('.residential-arrow'),dest=get('.residential-destination'),distance=get('.residential-distance'),near=get('.residential-nearby');
  const buttons=new Map<number,HTMLButtonElement>();let selected:HomePlot|null=null,target:HomePlot|null=null,arrivedAt=0,clock=0,nextCheck=0,lastNear=0;let lots:any[]=[];
  function lotById(id:number){return lots.find((l:any)=>l.plotId===id)||null;}
  async function refreshLots(){try{lots=await (economy?.getLots?.()||[]);}catch{lots=[];}}
  const marker=new TransformNode('selected residential plot marker',scene);
  const glow=new StandardMaterial('plot marker gold glow',scene);glow.diffuseColor=Color3.FromHexString('#f6bd59');glow.emissiveColor=new Color3(.5,.26,.05);
  const gem=MeshBuilder.CreateCylinder('gold plot guide diamond',{diameterTop:0,diameterBottom:0.76,height:0.8,tessellation:4},scene);
  const lower=MeshBuilder.CreateCylinder('gold plot guide lower diamond',{diameterTop:0.76,diameterBottom:0,height:0.8,tessellation:4},scene);
  gem.parent=marker;lower.parent=marker;gem.position.y=.4;lower.position.y=-.4;
  const ring=MeshBuilder.CreateTorus('walking target circle',{diameter:3.4,thickness:.09,tessellation:32},scene);ring.parent=marker;ring.position.y=-3.1;
  for(const m of [gem,lower,ring]){m.material=glow;m.isPickable=false;m.checkCollisions=false;}
  marker.setEnabled(false);
  function select(p:HomePlot) {
    selected=p;for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===p.id));
    const lot=lotById(p.id);
    const owner=lot?.ownerName?lot.ownerName+' home':(lot?.ownerId?'Owned home':'Vacant');
    const access=lot?.visitor?(' · '+lot.visitor+' access'):'';
    const house=lot?.houseId?(' · '+(lot.houseId)):' ';
    detail.textContent='Plot '+plotNumber(p.id)+' · '+(p.id<=15?'West':'East')+' neighborhood · '+p.w+' × '+p.d+' m · '+owner+access+house;
    guide.disabled=false;guide.textContent='Walk to Plot '+plotNumber(p.id);
  }
  for(const [row,plots] of directoryRows().entries()){
    for(const [index,p] of plots.entries()){
      if(index===3){const lane=document.createElement('span');lane.className='residential-lane';lane.textContent=row===2?'✦':'│';lane.setAttribute('aria-label',row===2?'Fountain plaza':'Main road');map.appendChild(lane);}
      const button=document.createElement('button');button.type='button';button.className='residential-plot';button.textContent=plotNumber(p.id);button.setAttribute('aria-label','Plot '+plotNumber(p.id)+', vacant');button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>select(p));buttons.set(p.id,button);map.appendChild(button);
    }
  }
  function show(){resetMovement();shade.hidden=false;open.setAttribute('aria-expanded','true');void refreshLots().then(()=>{if(selected)select(selected);});if(target)select(target);close.focus();}
  function hide(){shade.hidden=true;open.setAttribute('aria-expanded','false');resetMovement();open.focus();}
  function clearGuide(){target=null;marker.setEnabled(false);hud.hidden=true;clear.disabled=true;}
  function start(p:HomePlot){target=p;const point=plotEntrance(p);marker.position.set(point.x,3.22,point.z);marker.setEnabled(true);hud.hidden=false;dest.textContent='Plot '+plotNumber(p.id);distance.textContent='Follow the golden marker';clear.disabled=false;arrivedAt=0;hide();}
  open.addEventListener('click',show);close.addEventListener('click',hide);clear.addEventListener('click',clearGuide);clear.disabled=true;
  guide.addEventListener('click',()=>{if(selected)start(selected);});
  get('.residential-cancel').addEventListener('click',clearGuide);
  shade.addEventListener('click',e=>{if(e.target===shade)hide();});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shade.hidden){e.preventDefault();hide();}});
  return {isOpen:()=>!shade.hidden,update(x:number,z:number,dt:number) {
    clock+=dt;
    if(target){
      const point=plotEntrance(target);const d=plotDistance(target,x,z);
      gem.position.y=.4+Math.sin(clock*3)*.16;lower.position.y=-.4+Math.sin(clock*3)*.16;
      gem.rotation.y=lower.rotation.y=clock*.7;
      arrow.style.transform='rotate('+guideAngle(point.x-x,point.z-z,camera.target.x-camera.position.x,camera.target.z-camera.position.z)+'rad)';
      if(clock>=nextCheck){nextCheck=clock+.2;const label=Math.ceil(d)+' m away';if(distance.textContent!==label)distance.textContent=label;}
      if(d<=PLOT_ARRIVAL_RADIUS){const name=plotNumber(target.id);const lot=lotById(target.id);clearGuide();near.textContent='You reached Plot '+name+' · '+(lot?.ownerName?lot.ownerName+' home':'Vacant');near.hidden=false;arrivedAt=clock+3.5;lastNear=0;}
    }
    if(!target&&clock>=nextCheck){
      nextCheck=clock+.2;
      if(arrivedAt>clock)return;
      const closest=nearestPlot(x,z);
      const id=closest?.id??0;if(id!==lastNear||(!id&&!near.hidden)){lastNear=id;near.hidden=!id;if(id){const lot=lotById(id);near.textContent='Plot '+plotNumber(id)+' · '+(lot?.ownerName?lot.ownerName+' home':'Vacant');}}
    } else if(target&&!near.hidden)near.hidden=true;
  }};
}
