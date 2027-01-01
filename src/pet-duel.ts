import { elementMultiplier, type AbilityEffect, type PetDef, type PetElement, type WildDef } from './pet-catalog.ts';
import type { HeroProfile } from './field-combat';
import type { PetGrowth } from './pet-progress';

export type DuelFighter = {
  name: string;
  element: PetElement;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
};
export type DuelState = {
  hero: HeroProfile | null;
  heroGuard: boolean;
  counter: 'hero'|'pet'|null;
  pet: DuelFighter & { abilityName: string; abilityDetail: string; abilityEffect: AbilityEffect; abilityPower: number; abilityTier: number; abilityCooldown: number; level: number };
  foe: DuelFighter & { intro: string };
  round: number;
  cooldown: number;
  seed: number;
  burn: number;
  poison: number;
  stun: number;
  atkDown: number;
  defDown: number;
  shield: boolean;
  log: string[];
  over: 'win' | 'lose' | 'fled' | null;
};

export function startDuel(pet: PetDef, wild: WildDef, seed = 20261225, growth?: PetGrowth | null, hero?: HeroProfile): DuelState {
  const stats = growth?.stats ?? pet.stats;
  return {
    hero: hero ? {...hero} : null, heroGuard:false, counter:null,
    pet: {
      name: pet.name,
      element: pet.element,
      hp: stats.hp,
      maxHp: stats.hp,
      atk: stats.attack,
      def: stats.defense,
      speed: stats.speed,
      abilityName: pet.ability.name,
      abilityDetail: pet.ability.detail,
      abilityEffect: pet.ability.effect,
      abilityPower: growth?.abilityPower ?? pet.ability.power,
      abilityTier: growth?.abilityTier ?? 0,
      abilityCooldown: growth?.abilityCooldown ?? 3,
      level: growth?.level ?? 1,
    },
    foe: {
      name: wild.name,
      element: wild.element,
      hp: wild.hp,
      maxHp: wild.hp,
      atk: wild.attack,
      def: wild.defense,
      speed: wild.speed,
      intro: wild.intro,
    },
    round: 1,
    cooldown: 0,
    seed,
    burn: 0,
    poison: 0,
    stun: 0,
    atkDown: 0,
    defDown: 0,
    shield: false,
    log: [wild.intro],
    over: null,
  };
}

function random(s: DuelState): number {
  s.seed = (s.seed * 1664525 + 1013904223) % 4294967296;
  return s.seed / 4294967296;
}

function hitDamage(s: DuelState, atk: number, def: number, mult: number, power: number): number {
  const reduction = Math.min(0.6, def / (def + 45));
  const variance = 0.92 + 0.16 * random(s);
  return Math.max(1, Math.round(atk * power * (1 - reduction) * mult * variance));
}

function foeDefense(s: DuelState): number {
  return s.foe.def * (s.defDown > 0 ? 0.7 : 1);
}

function rollPetHit(s: DuelState, power: number, ignoreDefense = false): number {
  const mult = elementMultiplier(s.pet.element, s.foe.element);
  const dmg = hitDamage(s, s.pet.atk, ignoreDefense ? 0 : foeDefense(s), mult, power);
  s.foe.hp = Math.max(0, s.foe.hp - dmg);
  const tag = mult > 1 ? ' Strong!' : mult < 1 ? ' Weak.' : '';
  s.log.push(`${s.pet.name} hits ${s.foe.name} for ${dmg}.${tag}`);
  return dmg;
}

function win(s: DuelState, text?: string) {
  s.over = 'win';
  s.log.push(text ?? `${s.foe.name} runs away. You win!`);
}

function endRound(s: DuelState) {
  s.counter=null;
  // Burn and poison hurt the foe at the end of the round.
  for (const kind of ['burn', 'poison'] as const) {
    const turns = s[kind];
    if (turns <= 0 || s.foe.hp <= 0) continue;
    const dmg = Math.max(2, Math.round(s.foe.maxHp * 0.06));
    s.foe.hp = Math.max(0, s.foe.hp - dmg);
    s[kind] = turns - 1;
    s.log.push(`${s.foe.name} loses ${dmg} HP from ${kind}.`);
    if (s.foe.hp <= 0) {
      win(s, `${s.foe.name} is driven away. You win!`);
      return;
    }
  }
  // Enemy turn.
  if (s.stun > 0) {
    s.stun--;
    s.log.push(`${s.foe.name} is dazed and cannot move.`);
  } else {
    const heroTarget=!!s.hero && (s.heroGuard || s.pet.hp<=0 || s.round%2===1);
    const atk=s.foe.atk*(s.atkDown>0?.75:1);
    s.counter=heroTarget?'hero':'pet';
    if(s.shield || s.heroGuard){
      s.shield=false;
      s.log.push(heroTarget?'You block the hit.':s.pet.name+' blocks the hit.');
    }else if(heroTarget && s.hero){
      const dmg=hitDamage(s,atk,s.hero.def,1,1);
      s.hero.hp=Math.max(0,s.hero.hp-dmg);
      s.log.push(s.foe.name+' hits you for '+dmg+'.');
      if(s.hero.hp<=0){
        s.over='lose';
        s.log.push('You are exhausted. Retreat and rest.');
        return;
      }
    }else{
      const mult=elementMultiplier(s.foe.element,s.pet.element);
      const dmg=hitDamage(s,atk,s.pet.def,mult,1);
      s.pet.hp=Math.max(0,s.pet.hp-dmg);
      const tag=mult>1?' Strong!':mult<1?' Weak.':'';
      s.log.push(s.foe.name+' hits '+s.pet.name+' for '+dmg+'.'+tag);
      if(s.pet.hp<=0){
        if(!s.hero){
          s.over='lose';
          s.log.push(s.pet.name+' is tired and must rest. You retreat.');
          return;
        }
        s.log.push(s.pet.name+' needs rest. You can still defend them.');
      }
    }
  }
  s.heroGuard=false;
  if (s.atkDown > 0) s.atkDown--;
  if (s.defDown > 0) s.defDown--;
  if (s.cooldown > 0) s.cooldown--;
  s.round++;
}

function useAbility(s: DuelState) {
  const p = s.pet;
  const effect = p.abilityEffect;
  s.log.push(`${p.name} uses ${p.abilityName}!`);
  if (effect === 'dazzle') {
    rollPetHit(s, p.abilityPower || 1.1);
    if (s.foe.hp > 0) {
      s.stun = Math.max(s.stun, 1);
      s.log.push(`${s.foe.name} is dazzled.`);
    }
  } else if (effect === 'dive') {
    rollPetHit(s, p.abilityPower || 1.5, true);
  } else if (effect === 'charge') {
    rollPetHit(s, p.abilityPower || 1.2);
    if (s.foe.hp > 0) {
      s.stun = Math.max(s.stun, 1);
      s.log.push(`${s.foe.name} is stunned.`);
    }
  } else if (effect === 'pounce') {
    rollPetHit(s, p.abilityPower || 0.85);
    if (s.foe.hp > 0) rollPetHit(s, p.abilityPower || 0.85);
  } else if (effect === 'flare') {
    rollPetHit(s, p.abilityPower || 1.25);
    if (s.foe.hp > 0) {
      s.burn = 3;
      s.log.push(`${s.foe.name} is burning.`);
    }
  } else if (effect === 'storm') {
    rollPetHit(s, p.abilityPower || 0.8);
    if (s.foe.hp > 0) {
      rollPetHit(s, p.abilityPower || 0.8);
      s.defDown = 2;
      s.log.push(`${s.foe.name} loses defense.`);
    }
  } else if (effect === 'guard') {
    s.shield = true;
    s.log.push(`${p.name} guards you. The next hit is blocked.`);
  } else if (effect === 'thunder') {
    const dmg = rollPetHit(s, p.abilityPower || 1.35);
    if (s.foe.hp > 0) {
      const heal = Math.max(4, Math.round(dmg * 0.5));
      s.pet.hp = Math.min(s.pet.maxHp, s.pet.hp + heal);
      s.atkDown = 2;
      s.log.push(`${p.name} heals ${heal} HP. ${s.foe.name} is numbed.`);
    }
  } else if (effect === 'heal') {
    const heal = Math.max(8, Math.round(s.pet.maxHp * (0.35 + 0.04 * s.pet.abilityTier)));
    s.pet.hp = Math.min(s.pet.maxHp, s.pet.hp + heal);
    s.atkDown = 2;
    s.log.push(`${p.name} heals ${heal} HP. ${s.foe.name} is calmed.`);
  } else if (effect === 'venom') {
    rollPetHit(s, p.abilityPower || 1.05);
    if (s.foe.hp > 0) {
      s.poison = 3;
      s.log.push(`${s.foe.name} is poisoned.`);
    }
  }
  s.cooldown = s.pet.abilityCooldown;
}

export function duelStrike(s: DuelState): DuelState {
  if (s.over || s.pet.hp<=0) return s;
  s.counter=null;
  rollPetHit(s, 1);
  if (s.foe.hp <= 0) {
    win(s);
    return s;
  }
  endRound(s);
  return s;
}

export function duelAbility(s: DuelState): DuelState {
  if (s.over || s.cooldown > 0 || s.pet.hp<=0) return s;
  s.counter=null;
  useAbility(s);
  if (s.foe.hp <= 0) {
    win(s, `${s.foe.name} is driven away. You win!`);
    return s;
  }
  endRound(s);
  return s;
}

export function duelFlee(s: DuelState): DuelState {
  if (s.over) return s;
  s.over = 'fled';
  s.log.push('You call your Amikin back and step away.');
  return s;
}


/** The hero uses the actual chosen archetype; a companion can tire without resetting hero HP. */
export function duelHeroStrike(s:DuelState):DuelState {
  if(s.over || !s.hero || s.hero.hp<=0)return s;
  s.counter=null;
  const dmg=hitDamage(s,s.hero.atk,foeDefense(s),1,1);
  s.foe.hp=Math.max(0,s.foe.hp-dmg);
  s.log.push('You use '+s.hero.label.toLowerCase()+' for '+dmg+' damage.');
  if(s.foe.hp<=0)win(s);
  else endRound(s);
  return s;
}
export function duelHeroGuard(s:DuelState):DuelState {
  if(s.over || !s.hero || s.hero.hp<=0)return s;
  s.heroGuard=true;
  s.log.push('You guard your companion.');
  endRound(s);
  return s;
}


/** Real-time contacts reuse the same damage, element and companion ability rules,
 * but never invoke an enemy turn. The field clock owns retaliation and cooldowns. */
export function fieldHeroHit(s:DuelState){
  if(s.over || !s.hero || s.hero.hp<=0)return;
  const dmg=hitDamage(s,s.hero.atk,foeDefense(s),1,1);
  s.foe.hp=Math.max(0,s.foe.hp-dmg);
  s.log.push('You use '+s.hero.label.toLowerCase()+' for '+dmg+' damage.');
  if(s.foe.hp<=0)win(s);
}
export function fieldPetHit(s:DuelState,ability:boolean,hit:boolean){
  if(s.over || s.pet.hp<=0)return;
  if(ability){
    if(hit)useAbility(s);
    else s.log.push(s.pet.name+' misses.');
    s.cooldown=Math.max(4,s.pet.abilityCooldown*2.2);
    if(s.stun>0)s.stun=Math.max(s.stun,1.4);
  }else if(hit)rollPetHit(s,1);
  else s.log.push(s.pet.name+' misses.');
  if(s.foe.hp<=0)win(s);
}
export function fieldEnemyHit(s:DuelState,target:'hero'|'pet',guarding:boolean){
  if(s.over)return;
  if(target==='pet'&&s.pet.hp<=0)target='hero';
  s.counter=target;
  if(s.shield||guarding){
    s.shield=false;s.log.push(target==='hero'?'You block the hit.':s.pet.name+' blocks the hit.');
    return;
  }
  const atk=s.foe.atk*(s.atkDown>0?.75:1);
  if(target==='hero'&&s.hero){
    const dmg=hitDamage(s,atk,s.hero.def,1,1);
    s.hero.hp=Math.max(0,s.hero.hp-dmg);s.log.push(s.foe.name+' hits you for '+dmg+'.');
    if(!s.hero.hp){s.over='lose';s.log.push('You are exhausted. Retreat and rest.');}
  }else{
    const dmg=hitDamage(s,atk,s.pet.def,elementMultiplier(s.foe.element,s.pet.element),1);
    s.pet.hp=Math.max(0,s.pet.hp-dmg);s.log.push(s.foe.name+' hits '+s.pet.name+' for '+dmg+'.');
    if(!s.pet.hp)s.log.push(s.pet.name+' needs rest.');
  }
}
export function fieldStatusTick(s:DuelState){
  if(s.over)return;
  for(const kind of ['burn','poison'] as const){
    if(s[kind]<=0)continue;
    s[kind]--;
    const dmg=Math.max(2,Math.round(s.foe.maxHp*.06));
    s.foe.hp=Math.max(0,s.foe.hp-dmg);s.log.push(s.foe.name+' loses '+dmg+' HP from '+kind+'.');
    if(!s.foe.hp){win(s);return;}
  }
  if(s.atkDown>0)s.atkDown--;
  if(s.defDown>0)s.defDown--;
}
