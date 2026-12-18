import { Color3, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';

// Local prototype shop economy: prices and stock are deliberately isolated
// from multiplayer identities and future server-authoritative transactions.
export const MARKET_PRODUCTS=[
  {name:'HALAMANAN',vendor:'Aling Flora',item:'Flower seeds',price:12,description:'Seeds for a colorful garden.'},
  {name:'PAMINGWIT',vendor:'Mang Isko',item:'Fishing bait',price:15,description:'Bait for your next fishing trip.'},
  {name:'PANDAYAN',vendor:'Kuya Ben',item:'Training shield',price:45,description:'A sturdy practice shield.'},
  {name:'BAHAY KUBO',vendor:'Aling Nena',item:'Bamboo lantern',price:20,description:'A cozy decoration for home.'},
  {name:'KUSINA NI LOLA',vendor:'Lola Cora',item:'Bibingka',price:10,description:'Freshly baked rice cake.'},
  {name:'PET STORE',vendor:'Ate Mica',item:'Pet bowl',price:18,description:'A bowl for a future companion.'},
  {name:'BOTIKA NG BAYAN',vendor:'Doc Lina',item:'Herbal tea',price:14,description:'A soothing herbal drink.'},
  {name:'BIHIS ISLA',vendor:'Ate Rosa',item:'Festival scarf',price:25,description:'A colorful woven scarf.'},
  {name:'GAWANG KAMAY',vendor:'Mang Tino',item:'Wooden figurine',price:30,description:'A handmade souvenir.'},
  {name:'LAKBAY ISLA',vendor:'Kuya Pio',item:'Travel map',price:16,description:'A keepsake island map.'}
] as const;

const KEY='isla-familia-market-prototype-v1';
type Save={coins:number;items:Record<string,number>};
const initial=():Save=>{
  try{
    const data=JSON.parse(localStorage.getItem(KEY)||'null') as Partial<Save>|null;
    if(data&&typeof data.coins==='number'&&Number.isFinite(data.coins)&&data.coins>=0&&data.items&&typeof data.items==='object')
      return {coins:Math.floor(data.coins),items:data.items};
  }catch{/* private browsing or invalid save */}
  return {coins:200,items:{}};
};
export function createMarketVendors(scene:Scene,player:{position:Vector3}){
  let save=initial(),open=false,nearest=-1;
  const positions=Array.from({length:20},(_,i)=>{
    const centerX=176,centerZ=-115,dx=centerX/Math.hypot(centerX,centerZ),dz=centerZ/Math.hypot(centerX,centerZ);
    const arrival=Math.atan2(-dx,-dz),opening=.90;
    const a=arrival+opening/2+(i+.5)*(Math.PI*2-opening)/20;
    return {x:centerX+Math.sin(a)*29.8,z:centerZ+Math.cos(a)*29.8};
  });
  const vendorRoot=new TransformNode('market vendor NPC group',scene);
  vendorRoot.setEnabled(false);
  const outfit=MARKET_PRODUCTS.map((_,i)=>{
    const m=new StandardMaterial('market vendor clothing '+i,scene);
    m.diffuseColor=Color3.FromHexString(['#e99a72','#74b8a5','#e9c36b','#9ba9dc','#d99bb1'][i%5]);return m;
  });
  const skin=new StandardMaterial('market vendor warm skin',scene);
  skin.diffuseColor=Color3.FromHexString('#d99c76');
  const hair=new StandardMaterial('market vendor dark hair',scene);
  hair.diffuseColor=Color3.FromHexString('#44362d');
  // One approachable vendor for each of the twenty storefronts.
  // The two shop rings reuse the same ten department catalogs.
  for(let i=0;i<20;i++){
    const p=positions[i],body=MeshBuilder.CreateCapsule('market vendor '+MARKET_PRODUCTS[i%10].vendor+' '+i,
      {height:1.85,radius:.45},scene);
    body.position.set(p.x,1.04,p.z);body.material=outfit[i%10];body.isPickable=false;
    body.parent=vendorRoot;
    body.checkCollisions=false;
    const head=MeshBuilder.CreateSphere('market vendor head '+i,{diameter:1.02,segments:10},scene);
    head.position.set(p.x,2.16,p.z);head.material=skin;head.isPickable=false;
    head.parent=vendorRoot;
    const cap=MeshBuilder.CreateSphere('market vendor hair '+i,{diameter:1.04,segments:10},scene);
    cap.scaling.y=.34;cap.position.set(p.x,2.53,p.z);cap.material=hair;cap.isPickable=false;
    cap.parent=vendorRoot;
  }
  const panel=document.createElement('section');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Market vendor');
  panel.style.cssText='display:none;position:fixed;z-index:900;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,86vw);max-height:80vh;overflow:auto;box-sizing:border-box;padding:18px;border:2px solid #e9c987;border-radius:18px;background:#183d43f2;color:#fff8e9;font:15px system-ui;box-shadow:0 12px 40px #0007';
  const title=document.createElement('h3'),speech=document.createElement('p'),balance=document.createElement('p'),buy=document.createElement('button'),close=document.createElement('button');
  title.style.margin='0 0 8px';speech.style.lineHeight='1.5';
  for(const button of [buy,close]){
    button.style.cssText='padding:10px 14px;margin:5px;border:0;border-radius:10px;font:700 14px system-ui;touch-action:manipulation;cursor:pointer';
  }
  buy.style.background='#f1c66c';close.style.background='#e7eee8';
  close.textContent='Close';close.onclick=()=>{open=false;panel.style.display='none';};
  panel.append(title,speech,balance,buy,close);document.body.append(panel);
  const prompt=document.createElement('button');
  prompt.style.cssText='display:none;position:fixed;z-index:890;left:50%;bottom:15%;transform:translateX(-50%);border:2px solid #f4d487;border-radius:22px;padding:10px 18px;background:#16464b;color:white;font:700 14px system-ui;touch-action:manipulation';
  prompt.textContent='Talk to vendor';document.body.append(prompt);
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{/* local-only fallback */}};
  function show(){
    if(nearest<0)return;
    open=true;panel.style.display='block';prompt.style.display='none';
    const p=MARKET_PRODUCTS[nearest%10];
    title.textContent=p.vendor+' · '+p.name;
    speech.textContent='Kumusta! '+p.description+' Would you like to buy '+p.item+'?';
    const refresh=()=>{balance.textContent='Your coins: '+save.coins+' · '+p.item+' owned: '+(save.items[p.item]||0);};
    refresh();buy.textContent='Buy '+p.item+' · '+p.price+' coins';
    buy.onclick=()=>{
      if(save.coins<p.price){speech.textContent='You need more coins for this item.';return;}
      save.coins-=p.price;save.items[p.item]=(save.items[p.item]||0)+1;
      persist();speech.textContent='Salamat! You bought '+p.item+'.';refresh();
    };
  }
  prompt.onclick=show;
  const key=(e:KeyboardEvent)=>{
    if(e.code==='KeyE'&&!e.repeat&&!open&&nearest>=0)show();
    else if(e.code==='Escape'&&open)close.click();
  };
  window.addEventListener('keydown',key);
  let last=0;
  return {update(dt:number){
    last+=dt;if(last<.15)return;last=0;
    const inMarket=Math.hypot(player.position.x-176,player.position.z+115)<115;
    if(vendorRoot.isEnabled()!==inMarket)vendorRoot.setEnabled(inMarket);
    if(open)return;
    nearest=-1;
    if(!inMarket){prompt.style.display='none';return;}let distance=4.2;
    for(let i=0;i<positions.length;i++){
      const p=positions[i],d=Math.hypot(player.position.x-p.x,player.position.z-p.z);
      if(d<distance){nearest=i;distance=d;}
    }
    prompt.style.display=nearest>=0?'block':'none';
    if(nearest>=0)prompt.textContent='Talk · '+MARKET_PRODUCTS[nearest%10].vendor;
  },isOpen:()=>open};
}
