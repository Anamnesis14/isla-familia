import type { ArchetypeOption, Accessory } from './character-look';

export const classes = [
  ['explorer','Explorer','Explorer','none','Linen','Lagoon','Ember'],
  ['wizard','Wizard','Wizard','wizard-hat','Starlight','Sunflare','Moonmist'],
  ['archer','Archer','Archer','hat','Canopy','Copperleaf','Snowpine'],
  ['sword','Swordsman','Swordswoman','helmet','Steel','Ember','Pearl'],
  ['ninja','Ninja','Ninja','mask','Midnight','Crimson','Frost'],
  ['prince','Prince','Princess','crown','Sapphire','Rose','Ivory'],
  ['king','King','Queen','cape-royal','Imperial','Solstice','Aurora'],
  ['brawler','Brawler','Brawler','none','Thunder','Blaze']
] as const;
const colors=[
  ['#e6d5b0','#3f8f92','#c96a4d'],['#4b3f9a','#c73f47','#7ce0c4'],['#206346','#d9b77a','#7ce0c4'],
  ['#b52f36','#c73f47','#3b6fd0'],['#227f81','#c73f47','#9aa6b0'],
  ['#294893','#e681a8','#d9b77a'],['#992039','#d9b77a','#7ce0c4'],
  ['#e49b21','#c73f47']
];
/** Class id to KayKit motion rig base key. Empty string keeps the skater rig. */
export const CLASS_RIGS: Record<string,string> = {
  wizard:'kaykit-mage', sword:'kaykit-knight', brawler:'kaykit-barbarian', ninja:'kaykit-rogue', archer:'kaykit-rogue'
};
export function classRigKey(className:string,gender:'male'|'female'):string|null{
  const base=CLASS_RIGS[className];
  return base ? base+(gender==='female'?'-female':'') : null;
}
export const heroStyles:ArchetypeOption[]=classes.flatMap(([id,label,,hat,...styles],i)=>
  styles.map((style,j):ArchetypeOption=>({
    key:'hero-'+id+'-'+j,label:label+' · '+style,tagline:style+' collection',
    defaults:{
      skin:['#ffb479','#b97a4e','#f7dcc8'][j],
      hair:['#354267','#8a4424','#cfd6dc'][j],
      eyes:['#3f6fb5','#6b3f1f','#3f8f5a'][j],
      expression:id==='explorer'?'smile':j===1?'brave':j===2?'calm':'bright',
      top:colors[i][j],bottom:['#333a63','#6b4a33','#4c5560'][j],
      accessory:hat as Accessory
    }
  }))
);
