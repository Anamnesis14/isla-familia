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
  };
}

/** The movement controller defines screen right as forward cross up. */
export function bearing(dx:number,dz:number,alpha:number) {
  const east = -Math.cos(alpha), north = -Math.sin(alpha);
  return Math.atan2(dz*east-dx*north, dx*east+dz*north)*180/Math.PI;
}

