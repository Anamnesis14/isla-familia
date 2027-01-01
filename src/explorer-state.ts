/** Practice HP belongs to the local player. It never gates travel or movement. */
export const meals = { Bibingka: 25, 'Herbal tea': 40 } as const;
export type Meal = keyof typeof meals;
export function practiceHealth(initial: unknown, save: (hp:number) => void) {
  let hp = typeof initial === 'number' && Number.isInteger(initial) && initial >= 0 && initial <= 100 ? initial : 100;
  let rest = 0;
  function set(value:number) {
    hp = Math.max(0, Math.min(100, value));
    save(hp);
  }
  return {
    get hp() { return hp; },
    strike(shield:boolean) {
      const cost = shield ? 2 : 5;
      if (hp < cost) return false;
      rest = 0;
      set(hp - cost);
      return true;
    },
    battleDamage(damage:number) {
      if(Number.isFinite(damage) && damage>0){rest=0;set(hp-Math.round(damage));}
    },
    recover(seconds:number, resting:boolean) {
      if (!resting || hp === 100) { rest=0; return; }
      rest += seconds;
      if (rest >= 5) { set(hp+5); rest=0; }
    },
    eat(item:Meal, consume:(item:Meal)=>boolean) {
      if (hp === 100 || !consume(item)) return false;
      set(hp + meals[item]);
      return true;
    },
    /** Enemy damage. Guarding cuts the damage before it reaches the player. */
    hurt(amount:number, guarded=false) {
      const raw = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
      if (raw <= 0) return hp;
      rest = 0;
      set(hp - (guarded ? Math.max(1, Math.round(raw * 0.3)) : raw));
      return hp;
    },
    /** Companion healing. Never exceeds 100 HP. */
    heal(amount:number) {
      const add = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
      if (add <= 0 || hp === 100) return false;
      set(hp + add);
      return true;
    },
    /** Server field health is absolute, not a client-reported delta. */
    syncFieldHp(value:number) {
      if(Number.isFinite(value)&&Math.round(value)!==hp){rest=0;set(Math.round(value));}
      return hp;
    },
    /** Safe recovery after defeat. Keeps more health if the player already has it. */
    revive(value=40) {
      set(Math.max(hp, Math.max(1, Math.min(100, Math.round(value)))));
      rest = 0;
      return hp;
    },
  };
}

/** The movement controller defines screen right as forward cross up. */
export function bearing(dx:number,dz:number,alpha:number) {
  const east = -Math.cos(alpha), north = -Math.sin(alpha);
  return Math.atan2(dz*east-dx*north, dx*east+dz*north)*180/Math.PI;
}

