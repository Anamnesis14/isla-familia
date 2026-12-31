import { ArcRotateCamera, TransformNode, type Mesh, type Scene, Vector3 } from '@babylonjs/core';
import { Craft } from './village-craft';
import { PET_WINS_KEY, WILDS, elementMultiplier, type WildDef } from './pet-catalog';
import { duelAbility, duelFlee, duelStrike, startDuel, type DuelState } from './pet-duel';
import './pet-battle.css';

type Offer = (title: string, caption: string, perform: () => void, priority?: number) => void;
type Skills = ReturnType<typeof import('./field-skills').fieldSkills>;

function buildWildModel(scene: Scene, wild: WildDef): TransformNode {
  const root = new TransformNode('Wild animal ' + wild.name, scene);
  const { color, accent } = wild;
  const ink = '#241f2b';
  const c = new Craft();
  if (wild.shape === 'rat') {
    c.oval(color, 0, 0.3, 0, 0.42, 0.34, 0.62);
    c.oval(color, 0, 0.34, 0.34, 0.34, 0.3, 0.36);
    c.oval(accent, 0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(accent, -0.14, 0.54, 0.28, 0.22, 0.24, 0.1);
    c.oval(ink, 0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(ink, -0.09, 0.4, 0.48, 0.07, 0.09, 0.06);
    c.oval(accent, 0, 0.28, 0.54, 0.12, 0.1, 0.08);
    c.pole(accent, { x: 0, y: 0.26, z: -0.3 }, { x: 0.28, y: 0.3, z: -0.92 }, 0.06);
    for (const side of [-1, 1])
      c.oval(accent, side * 0.16, 0.15, 0.2, 0.14, 0.1, 0.18);
  } else if (wild.shape === 'crow') {
    c.oval(color, 0, 0.56, 0, 0.52, 0.46, 0.86);
    c.oval(color, 0, 0.9, 0.36, 0.36, 0.34, 0.38);
    c.oval(accent, 0, 0.86, 0.6, 0.14, 0.12, 0.28);
    c.oval(accent, 0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.oval(accent, -0.12, 0.97, 0.5, 0.07, 0.08, 0.06);
    c.block(color, 0, 0.54, -0.56, 0.3, 0.1, 0.5, 0, -0.3, 0);
    for (const side of [-1, 1]) {
      c.block(color, side * 0.34, 0.58, -0.06, 0.46, 0.08, 0.5, 0, 0, side * 0.32);
      c.oval(accent, side * 0.12, 0.08, 0.04, 0.06, 0.2, 0.06);
    }
  } else if (wild.shape === 'snake') {
    c.oval(color, 0, 0.18, 0, 0.82, 0.3, 0.82);
    c.oval(color, 0, 0.36, 0, 0.58, 0.26, 0.58);
    c.oval(color, 0, 0.52, 0.2, 0.42, 0.28, 0.46);
    c.oval(color, 0, 0.7, 0.36, 0.34, 0.3, 0.44);
    c.oval(accent, 0.13, 0.74, 0.52, 0.09, 0.11, 0.07);
    c.oval(accent, -0.13, 0.74, 0.52, 0.09, 0.11, 0.07);
    c.oval('#e65651', 0, 0.64, 0.62, 0.05, 0.04, 0.18);
    c.oval(accent, 0, 0.42, 0.02, 0.3, 0.14, 0.3);
    c.oval(accent, 0, 0.56, 0.22, 0.2, 0.1, 0.22);
  } else {
    // Wild boar.
    c.oval(color, 0, 0.62, 0, 1.0, 0.78, 1.3);
    c.oval(color, 0, 0.64, 0.62, 0.66, 0.58, 0.6);
    c.oval(accent, 0, 0.58, 0.9, 0.4, 0.28, 0.28);
    c.oval(ink, 0.18, 0.72, 0.84, 0.08, 0.1, 0.06);
    c.oval(ink, -0.18, 0.72, 0.84, 0.08, 0.1, 0.06);
    for (const side of [-1, 1]) {
      c.round(accent, side * 0.18, 0.52, 0.94, 0.1, 0.32, 0.1);
      c.oval(color, side * 0.32, 0.86, 0.54, 0.2, 0.26, 0.14, 0, side * 0.3);
      c.block(color, side * 0.3, 0.24, 0.38, 0.24, 0.48, 0.26);
      c.block(color, side * 0.3, 0.24, -0.38, 0.24, 0.48, 0.26);
      c.block(ink, side * 0.3, 0.05, 0.38, 0.26, 0.12, 0.28);
      c.block(ink, side * 0.3, 0.05, -0.38, 0.26, 0.12, 0.28);
    }
    c.pole(color, { x: 0, y: 0.7, z: -0.62 }, { x: 0.1, y: 0.84, z: -0.92 }, 0.08);
  }
  c.finish(root, wild.name + ' body');
  return root;
}

export function createPetBattle(scene: Scene, player: Mesh, skills: Skills, onWin?: (wild: WildDef) => void, camera?: ArcRotateCamera) {
  let wins = 0;
  try {
    wins = Number(localStorage.getItem(PET_WINS_KEY)) || 0;
  } catch {
    /* storage is optional */
  }
  const wilds = WILDS.map((def, i) => {
    const root = buildWildModel(scene, def);
    root.position.set(def.x, 0.12, def.z);
    root.setEnabled(false);
    return { def, root, x: def.x, z: def.z, r: def.r, phase: i * 1.37, dead: false, respawn: 0 };
  });
  const toast = document.createElement('output');
  toast.className = 'isla-toast';
  toast.hidden = true;
  document.body.append(toast);
  let toastTimer = 0;
  function notify(text: string) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast.hidden = true), 2800);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'isla-duel';
  dialog.innerHTML = `
    <div class="isla-duel-board">
      <div class="isla-duel-side">
        <small class="isla-duel-element" data-foe-element></small>
        <strong data-foe-name></strong>
        <div class="isla-duel-hp"><i data-foe-hp></i></div>
        <span data-foe-hp-text></span>
      </div>
      <span class="isla-duel-vs">VS</span>
      <div class="isla-duel-side">
        <small class="isla-duel-element" data-pet-element></small>
        <strong data-pet-name></strong>
        <div class="isla-duel-hp pet"><i data-pet-hp></i></div>
        <span data-pet-hp-text></span>
      </div>
    </div>
    <p class="isla-duel-tip" data-tip></p>
    <div class="isla-duel-log" aria-live="polite" data-log></div>
    <div class="isla-duel-actions">
      <button type="button" data-act="strike">Strike</button>
      <button type="button" data-act="ability"></button>
      <button type="button" data-act="run">Run</button>
    </div>
    <p class="isla-duel-result" hidden data-result></p>
    <button type="button" class="isla-duel-close" hidden data-close>Close</button>`;
  document.body.append(dialog);
  const q = <T extends HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const foeName = q('[data-foe-name]'),
    foeElement = q('[data-foe-element]'),
    foeHp = q('[data-foe-hp]'),
    foeHpText = q('[data-foe-hp-text]'),
    petName = q('[data-pet-name]'),
    petElement = q('[data-pet-element]'),
    petHp = q('[data-pet-hp]'),
    petHpText = q('[data-pet-hp-text]'),
    tip = q('[data-tip]'),
    log = q('[data-log]'),
    actions = q('.isla-duel-actions'),
    strike = q<HTMLButtonElement>('[data-act="strike"]'),
    ability = q<HTMLButtonElement>('[data-act="ability"]'),
    run = q<HTMLButtonElement>('[data-act="run"]'),
    result = q('[data-result]'),
    close = q<HTMLButtonElement>('[data-close]');
  const put = (node: HTMLElement, value: string) => {
    if (node.textContent !== value) node.textContent = value;
  };
  let duel: DuelState | null = null;
  let savedCamera: { alpha: number; beta: number; radius: number; target: Vector3 } | null = null;
  let active: (typeof wilds)[number] | null = null;
  let settled = false;
  let reward: { gained: number; leveledTo: number | null } | null = null;

  function render() {
    if (!duel) return;
    const d = duel;
    put(foeName, d.foe.name);
    put(petName, d.pet.name);
    put(foeElement, d.foe.element);
    put(petElement, d.pet.element + ' · Lv ' + d.pet.level + ' · your Amikin');
    foeHp.style.width = (d.foe.hp / d.foe.maxHp) * 100 + '%';
    petHp.style.width = (d.pet.hp / d.pet.maxHp) * 100 + '%';
    put(foeHpText, 'HP ' + d.foe.hp + ' / ' + d.foe.maxHp);
    put(petHpText, 'HP ' + d.pet.hp + ' / ' + d.pet.maxHp);
    const mine = elementMultiplier(d.pet.element, d.foe.element),
      theirs = elementMultiplier(d.foe.element, d.pet.element);
    let copy = mine > 1 ? `${d.pet.name} is strong against ${d.foe.element} (+50% damage).` : mine < 1 ? `${d.pet.name} is weak against ${d.foe.element} (−25% damage).` : 'Even element match.';
    copy += theirs > 1 ? ` ${d.foe.name} is strong against ${d.pet.element} (+50% damage to you).` : theirs < 1 ? ` ${d.foe.name} is weak against ${d.pet.element}.` : '';
    put(tip, copy);
    log.replaceChildren(
      ...d.log.slice(-4).map((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }),
    );
    log.scrollTop = log.scrollHeight;
    const ready = d.cooldown > 0 ? 'ready in ' + d.cooldown : 'ready';
    put(ability, `${d.pet.abilityName} (${ready})`);
    ability.disabled = d.cooldown > 0 || !!d.over;
    strike.disabled = !!d.over;
    run.disabled = !!d.over;
    if (d.over) {
      result.hidden = false;
      let winCopy = `Victory! ${d.pet.name} drove ${d.foe.name} away from the farm animals.`;
      if (d.over === 'win' && reward) {
        winCopy += ` +${reward.gained} XP.`;
        if (reward.leveledTo) winCopy += ` Level up! ${d.pet.name} is now level ${reward.leveledTo}.`;
      }
      put(
        result,
        d.over === 'win'
          ? winCopy
          : d.over === 'fled'
            ? 'You stepped away. Your Amikin is safe.'
            : `${d.pet.name} needs rest. You retreat together.`,
      );
      actions.hidden = true;
      close.hidden = false;
    } else {
      result.hidden = true;
      actions.hidden = false;
      close.hidden = true;
    }
  }

  function open(def: WildDef) {
    const pet = skills.pet;
    if (!pet) {
      notify('Choose one Amikin partner from the Amikin menu first.');
      return;
    }
    active = wilds.find((w) => w.def === def) ?? null;
    settled = false;
    reward = null;
    duel = startDuel(pet, def, (Date.now() % 100000) + 1, skills.growth);
    if (camera && active) {
      savedCamera = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, target: camera.target.clone() };
      const foe = active.root.position;
      camera.setTarget(new Vector3((player.position.x + foe.x) / 2, 1.3, (player.position.z + foe.z) / 2));
      camera.alpha = Math.atan2(player.position.z - foe.z, player.position.x - foe.x);
      camera.beta = 1.05;
      camera.radius = Math.max(6, Math.min(10, Math.hypot(player.position.x - foe.x, player.position.z - foe.z) + 4));
    }
    render();
    dialog.showModal();
  }

  function act(kind: string) {
    if (!duel || duel.over) return;
    if (kind === 'strike') duelStrike(duel);
    else if (kind === 'ability') duelAbility(duel);
    else duelFlee(duel);
    if (duel.over && !settled) {
      settled = true;
      if (duel.over === 'win' && active) {
        wins++;
        try {
          localStorage.setItem(PET_WINS_KEY, String(wins));
        } catch {
          /* storage is optional */
        }
        const gain = skills.gainWin(active.def);
        reward = gain
          ? { gained: gain.gained, leveledTo: gain.levelAfter > gain.levelBefore ? gain.levelAfter : null }
          : null;
        if (reward) {
          duel.log.push(`${duel.pet.name} gains ${reward.gained} XP.`);
          if (reward.leveledTo) {
            duel.log.push(`Level up! ${duel.pet.name} reached level ${reward.leveledTo}.`);
            skills.celebrate(reward.leveledTo);
          }
        }
        active.dead = true;
        active.respawn = 45;
        active.root.setEnabled(false);
        onWin?.(active.def);
      }
    }
    render();
  }
  strike.onclick = () => act('strike');
  ability.onclick = () => act('ability');
  run.onclick = () => act('run');
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (camera && savedCamera) {
      camera.alpha = savedCamera.alpha;
      camera.beta = savedCamera.beta;
      camera.radius = savedCamera.radius;
      camera.setTarget(savedCamera.target);
      savedCamera = null;
    }
    duel = null;
    active = null;
  });

  return {
    get isOpen() {
      return dialog.open;
    },
    update(dt: number, p: { x: number; z: number }) {
      for (const w of wilds) {
        if (w.dead) {
          w.respawn -= dt;
          if (w.respawn <= 0) {
            w.dead = false;
            w.root.setEnabled(true);
          }
          continue;
        }
        const near = Math.hypot(p.x - w.x, p.z - w.z) < 105;
        if (w.root.isEnabled() !== near) w.root.setEnabled(near);
        if (!near) continue;
        w.phase += dt * (0.26 + 0.05 * Math.cos(w.phase * 2));
        const u = Math.sin(w.phase),
          v = Math.cos(w.phase);
        w.root.position.set(
          w.x + w.r * u,
          0.12 + (w.def.shape === 'crow' ? 0.5 + 0.12 * Math.sin(w.phase * 2) : 0.04 * Math.abs(Math.sin(w.phase * 4))),
          w.z + w.r * 0.62 * v,
        );
        w.root.rotation.y = Math.atan2(-v * 0.62, u);
      }
    },
    offers(offer: Offer) {
      if (dialog.open) return;
      for (const w of wilds) {
        if (w.dead) continue;
        const d = Math.hypot(player.position.x - w.root.position.x, player.position.z - w.root.position.z);
        if (d > 3.7) continue;
        if (skills.pet)
          offer('Battle', w.def.name + ' · ' + w.def.element, () => open(w.def), 4.6 - d * 0.1);
        else
          offer(
            'Wild animal',
            w.def.name,
            () => notify('Choose one Amikin partner from the Amikin menu first.'),
            4.4 - d * 0.1,
          );
      }
    },
  };
}
