import type { ArchetypeOption, Accessory } from './character-look';

export const classes = [
  ['wizard','Wizard','Wizard','wizard-hat','Starlight','Sunflare','Moonmist'],
  ['archer','Archer','Archer','hat','Canopy','Copperleaf','Snowpine'],
  ['sword','Swordsman','Swordswoman','helmet','Steel','Ember','Pearl'],
  ['ninja','Ninja','Ninja','mask','Midnight','Crimson','Frost'],
  ['prince','Prince','Princess','crown','Sapphire','Rose','Ivory'],
  ['king','King','Queen','cape-royal','Imperial','Solstice','Aurora'],
  ['brawler','Brawler','Brawler','none','Thunder','Blaze']
] as const;
const colors=[
  ['#4b3f9a','#c73f47','#7ce0c4'],['#4f9a5f','#d9b77a','#7ce0c4'],
  ['#9aa6b0','#c73f47','#3b6fd0'],['#333a63','#c73f47','#9aa6b0'],
  ['#3b6fd0','#e681a8','#d9b77a'],['#6b4fb8','#d9b77a','#7ce0c4'],
  ['#3b6fd0','#c73f47']
];
export const heroStyles:ArchetypeOption[]=classes.flatMap(([id,label,,hat,...styles],i)=>
  styles.map((style,j):ArchetypeOption=>({
    key:'hero-'+id+'-'+j,label:label+' · '+style,tagline:style+' collection',
    defaults:{
      skin:['#f0b08a','#b97a4e','#f7dcc8'][(i+j)%3],
      hair:['#2c2430','#8a4424','#cfd6dc'][j],
      eyes:['#3f6fb5','#6b3f1f','#3f8f5a'][j],
      expression:j===1?'brave':j===2?'calm':'bright',
      top:colors[i][j],bottom:['#333a63','#6b4a33','#4c5560'][j],
      accessory:hat as Accessory
    }
  }))
);
