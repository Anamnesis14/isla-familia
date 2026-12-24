import {marketFront} from './expansion-layout';
import { Scene, Vector3 } from '@babylonjs/core';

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

const otherVendors=['Tita Yolly','Kuya Nico','Tatay Domeng','Mila','Kuya Caloy','Ate May','Tita Fe','Ninang Joy','Lolo Tony','Lina'];
const welcomes=[
  'May green thumb ka ba? I talk to my seedlings every morning.',
  'Tara, mangisda tayo! The quietest spot is at the end of the pier.',
  'Dahan-dahan. Good footwork comes before speed.',
  'Tuloy ka! I weave these lanterns by the window.',
  'Mainit pa! I saved the corner slice for you.',
  'Mahilig ka sa hayop? My dog thinks he owns this shop.',
  'Pahinga muna. The tea smells of fresh ginger.',
  'Bagay sa iyo ang pula! Try the bright colors for fiesta.',
  'Tingnan mo. I carved each of these from a fallen branch.',
  'Saan tayo? I know every jeepney route.',
  'Halika! Which flower reminds you of home?',
  'Kumusta ang dagat? My best catch was at sunrise.',
  'Mabuhay! A good shield should feel light in your hands.',
  'Pasok po. A little light makes a house feel like home.',
  'Kain tayo! My bibingka comes with extra niyog.',
  'Kumusta! Have you met the rabbits in the forest?',
  'Salabat, anyone? The ginger came from our farm.',
  'Heto, a scarf in the colors of the bay.',
  'Gawa ko iyan! I learned from my lolo.',
  'Tara na! Have you climbed the lighthouse yet?'
];
export const shopkeeper=(i:number)=>i<10?MARKET_PRODUCTS[i].vendor:otherVendors[i-10];
const KEY='isla-familia-market-prototype-v1';
type Save={coins:number;items:Record<string,number>};
const initial=():Save=>{
  try{
    const data=JSON.parse(localStorage.getItem(KEY)||'null') as Partial<Save>|null;
    if(data&&typeof data.coins==='number'&&Number.isSafeInteger(data.coins)&&data.coins>=0&&data.items&&typeof data.items==='object'&&!Array.isArray(data.items)){
      const items:Record<string,number>={};
      for(const product of MARKET_PRODUCTS){
        const count=(data.items as Record<string,unknown>)[product.item];
        if(typeof count==='number'&&Number.isSafeInteger(count)&&count>0)items[product.item]=count;
      }
      return {coins:data.coins,items};
    }
  }catch{/* private browsing or invalid save */}
  return {coins:200,items:{}};
};
const PRODUCT_ITEM_ID:Record<string,string>={
  'Flower seeds':'flower-seeds','Fishing bait':'fishing-bait','Training shield':'training-shield',
  'Bamboo lantern':'bamboo-lantern','Bibingka':'bibingka','Pet bowl':'pet-bowl',
  'Herbal tea':'herbal-tea','Festival scarf':'festival-scarf','Wooden figurine':'wooden-figurine',
  'Travel map':'travel-map'
};
export function createMarketVendors(scene:Scene,player:{position:Vector3},economy:any=null){
  let save=initial(),open=false,nearest=-1;
  const positions=Array.from({length:20},(_,i)=>marketFront(i));
  let interior=-1;
  // Storefront interaction points remain; no stationary vendor NPC crowd.
  const panel=document.createElement('section');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Market vendor');
  panel.setAttribute('aria-modal','true');panel.tabIndex=-1;
  panel.style.cssText='display:none;position:fixed;z-index:900;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,86vw);max-height:80vh;overflow:auto;box-sizing:border-box;padding:18px;border:2px solid #e9c987;border-radius:18px;background:#183d43f2;color:#fff8e9;font:15px system-ui;box-shadow:0 12px 40px #0007';
  const title=document.createElement('h3'),speech=document.createElement('p'),balance=document.createElement('p'),buy=document.createElement('button'),close=document.createElement('button');
  title.style.margin='0 0 8px';speech.style.lineHeight='1.5';
  for(const button of [buy,close]){
    button.style.cssText='padding:10px 14px;margin:5px;border:0;border-radius:10px;font:700 14px system-ui;touch-action:manipulation;cursor:pointer';
  }
  buy.style.background='#f1c66c';close.style.background='#e7eee8';
  close.textContent='Close';close.onclick=()=>{open=false;panel.style.display='none';prompt.focus();};
  panel.append(title,speech,balance,buy,close);document.body.append(panel);
  const prompt=document.createElement('button');
  prompt.className='isla-vendor-talk';
  prompt.style.cssText='display:none;position:fixed;z-index:890;left:50%;bottom:15%;transform:translateX(-50%);border:2px solid #f4d487;border-radius:22px;padding:10px 18px;background:#16464b;color:white;font:700 14px system-ui;touch-action:manipulation';
  prompt.textContent='Talk to vendor';document.body.append(prompt);
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{/* local-only fallback */}};
  function show(){
    if(nearest<0)return;
    open=true;panel.style.display='block';prompt.style.display='none';panel.focus();
    const p=MARKET_PRODUCTS[nearest%10];
    title.textContent=shopkeeper(nearest)+' · '+p.name;
    speech.textContent=welcomes[nearest];
    const refresh=()=>{const itemId=PRODUCT_ITEM_ID[p.item];const coins=economy? (economy.wallet()?.coins??0):save.coins;const owned=economy? (economy.inventory()?.[itemId]||0):(save.items[p.item]||0);balance.textContent='Your coins: '+coins+' · '+p.item+' owned: '+owned;};
    refresh();buy.textContent='Buy '+p.item+' · '+p.price+' coins';
    buy.disabled=save.coins<p.price;
    if(economy) buy.disabled=(economy.wallet()?.coins??0)<p.price;
    buy.onclick=async()=>{
      if(economy && (economy.wallet()?.coins??0)<p.price){speech.textContent='You need more coins for this item.';return;}
      if(save.coins<p.price){speech.textContent='You need more coins for this item.';return;}
      if(economy){
        const itemId=PRODUCT_ITEM_ID[p.item];
        const ok=itemId?await economy.buy(itemId,1):false;
        if(!ok){speech.textContent='Purchase failed. Try again.';return;}
        save.coins=economy.wallet().coins;save.items[p.item]=economy.inventory()[itemId]||0;
        persist();speech.textContent='Salamat! You bought '+p.item+'.';refresh();
        buy.disabled = (economy.wallet()?.coins??save.coins) < p.price; return;
      }
      save.coins-=p.price;save.items[p.item]=(save.items[p.item]||0)+1;
      persist();speech.textContent='Salamat! You bought '+p.item+'.';refresh();
      buy.disabled=save.coins<p.price;
    };
  }
  prompt.onclick=show;
  const key=(e:KeyboardEvent)=>{
    if(e.code==='Tab'&&open){
      // A disabled purchase button is not tabbable; keep the modal usable
      // when coins run out and when focus initially sits on the dialog.
      const first=buy.disabled?close:buy,last=close;
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===panel)){
        e.preventDefault();last.focus();
      }else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===panel)){
        e.preventDefault();first.focus();
      }
    }
    if(e.code==='KeyE'&&!e.repeat&&!open&&nearest>=0&&interior>=0)show();
    else if(e.code==='Escape'&&open)close.click();
  };
  window.addEventListener('keydown',key);
  let last=0;
  return {
    get wallet():Readonly<{coins:number;items:Readonly<Record<string,number>>}>{ return save; },
    consume(item:import('./explorer-state').Meal){
      if(!(save.items[item]>0))return false;
      save.items[item]--;
      persist();
      return true;
    },
    update(dt:number){
    last+=dt;if(last<.15)return;last=0;
    const inMarket=Math.hypot(player.position.x-176,player.position.z+115)<115;
    if(open)return;
    nearest=-1;
    if(!inMarket){prompt.style.display='none';return;}let distance=4.2;
    if(interior>=0)nearest=interior;
    else for(let i=0;i<positions.length;i++){
      const p=positions[i],d=Math.hypot(player.position.x-p.x,player.position.z-p.z);
      if(d<distance){nearest=i;distance=d;}
    }
    prompt.style.display=nearest>=0&&interior>=0?'block':'none';
    if(nearest>=0)prompt.textContent='Talk · '+shopkeeper(nearest);
  },isOpen:()=>open,setInterior:(index:number)=>{
    interior=index;nearest=index;last=1;prompt.style.display='none';
    if(open)close.click();
  }};
}
