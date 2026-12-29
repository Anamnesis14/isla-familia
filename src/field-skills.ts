import { buildGuardian } from './guardian';
import { TransformNode, type Mesh, type Scene } from '@babylonjs/core';
import { GUIDE } from './bayanihan-guide-state';
import { Craft } from './village-craft';
import { PET_BY_ID, PET_STORAGE_KEY, type PetDef, type WildDef } from './pet-catalog';
import { LEVEL_GAIN, PET_XP_KEY, addPetXp, growthFor, xpForWild } from './pet-progress';

type PetModel = { root: TransformNode; hover: number; flap: (t: number) => void };

export function buildPetModel(scene: Scene, pet: PetDef): PetModel {
  return buildGuardian(scene, pet);
}

export function fieldSkills(scene: Scene, player: Mesh) {
  let chosenId: string | null = null;
  let xp = 0;
  let snap = true;
  let stillTime = 0;
  // Recent player positions let the companion follow the same path around
  // corners instead of cutting straight through obstacles.
  let trail: { x: number; z: number }[] = [];
  let lastX = Number.NaN, lastZ = Number.NaN, pace = 0, lean = 0;
  let following = false;
  let guard = 0,
    dash = 0,
    recharge = 0,
    time = 0,
    land = false;
  try {
    const saved = localStorage.getItem(PET_STORAGE_KEY);
    if (saved && PET_BY_ID[saved]) chosenId = saved;
    following = !!chosenId;
  } catch {
    /* storage is optional */
  }
  if (chosenId) {
    try {
      const saved = JSON.parse(localStorage.getItem(PET_XP_KEY) || 'null');
      if (saved && saved.pet === chosenId && Number.isFinite(saved.xp)) xp = Math.max(0, Math.floor(saved.xp));
    } catch {
      /* storage is optional */
    }
  }
  let model: PetModel | null = chosenId ? buildPetModel(scene, PET_BY_ID[chosenId]) : null;
  // A short golden burst for a level up, shown beside the player.
  const LEVEL_MOMENT = 1.4;
  const burstRoot = new TransformNode('Amikin level burst', scene);
  const burst = new Craft();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    burst.oval('#ffe27a', Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, 0.22, 0.22, 0.22);
    burst.oval('#fff7d6', Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15, 0.1, 0.1, 0.1);
  }
  burst.oval('#ffd45e', 0, 0.25, 0, 0.42, 0.52, 0.42);
  burst.finish(burstRoot, 'Amikin level burst', true);
  burstRoot.setEnabled(false);
  let pendingLevel = 0,
    celebrateTime = 0;
  const levelToast = document.createElement('output');
  levelToast.className = 'isla-toast isla-levelup';
  levelToast.hidden = true;
  document.body.append(levelToast);
  let levelToastTimer = 0;
  function showLevelToast(level: number) {
    const pet = chosenId ? PET_BY_ID[chosenId] : null;
    if (!pet) return;
    levelToast.textContent =
      `Level up! ${pet.name} reached level ${level}. +${LEVEL_GAIN.hp} HP, +${LEVEL_GAIN.attack} Attack, +${LEVEL_GAIN.defense} Defense, +${LEVEL_GAIN.speed} Speed.`;
    levelToast.hidden = false;
    clearTimeout(levelToastTimer);
    levelToastTimer = window.setTimeout(() => (levelToast.hidden = true), 4200);
  }
  return {
    get guarding() {
      return guard > 0;
    },
    get dashing() {
      return dash > 0;
    },
    get caught() {
      return !!chosenId;
    },
    get following() {
      return following;
    },
    get ready() {
      return land;
    },
    get cooldown() {
      return recharge;
    },
    get pet() {
      return chosenId ? PET_BY_ID[chosenId] : null;
    },
    /** Level, XP and upgraded stats of the chosen Amikin. */
    get growth() {
      return chosenId ? growthFor(PET_BY_ID[chosenId], xp) : null;
    },
    /** Add XP from a battle win to the chosen Amikin. */
    gainWin(wild: WildDef) {
      if (!chosenId) return null;
      const result = addPetXp(PET_BY_ID[chosenId], xp, xpForWild(wild));
      xp = result.xp;
      try {
        localStorage.setItem(PET_XP_KEY, JSON.stringify({ pet: chosenId, xp }));
      } catch {
        /* storage is optional */
      }
      return result;
    },
    /** Celebrate a level up beside the player. Plays when the pet is next seen. */
    celebrate(level: number) {
      if (level > 1) pendingLevel = level;
    },
    /** A player can obtain only one Amikin. The choice is permanent. */
    choose(id: string) {
      if (chosenId || !PET_BY_ID[id]) return false;
      chosenId = id;
      xp = 0;
      following = true;
      try {
        localStorage.setItem(PET_STORAGE_KEY, id);
      } catch {
        /* storage is optional */
      }
      model?.root.dispose();
      model = buildPetModel(scene, PET_BY_ID[id]);
      model.root.position.copyFrom(player.position);
      snap = true;
      model.root.setEnabled(true);
      return true;
    },
    guard() {
      if (land) guard = 3;
    },
    dash() {
      if (land && !recharge) {
        dash = 0.24;
        recharge = 2;
      }
    },
    recall() {
      following = false;
    },
    summon() {
      if (!chosenId) return false;
      following = true;
      return true;
    },
    update(dt: number, allowed: boolean, pose: 'land'|'swim'|'dive'|'ride'='land') {
      time += dt;
      land = allowed;
      dash = land ? Math.max(0, dash - dt) : 0;
      guard = Math.max(0, guard - dt);
      recharge = Math.max(0, recharge - dt);
      if (!model) return;
      const visible = !!chosenId && following;
      if (model.root.isEnabled() !== visible) model.root.setEnabled(visible);
      if (!visible) {
        snap = true;
        if (burstRoot.isEnabled()) burstRoot.setEnabled(false);
        return;
      }
      const p = player.position,
        rot = player.rotation.y;
      const speed = Number.isFinite(lastX) && dt > 0 ? Math.hypot(p.x - lastX, p.z - lastZ) / dt : 0;
      lastX = p.x; lastZ = p.z;
      // Eased travel speed (m/s) picks the follow distance, lean and bounce.
      pace += (Math.min(14, speed) - pace) * (1 - Math.exp(-8 * Math.max(0, dt)));
      const tail = trail[trail.length - 1];
      if (!tail || Math.hypot(p.x - tail.x, p.z - tail.z) > .4) {
        trail.push({ x: p.x, z: p.z });
        if (trail.length > 32) trail.shift();
      }
      // Travel pose sets the altitude. An open menu pauses actions only.
      const behind = .86 + Math.min(.95, pace * .085);
      const beside = 1.19 + Math.min(.36, pace * .028);
      // Walk back along the trail to choose a point behind the player.
      let trailX = p.x - Math.sin(rot) * behind, trailZ = p.z - Math.cos(rot) * behind, left = behind;
      if (trail.length > 1) {
        let cx = p.x, cz = p.z;
        for (let i = trail.length - 1; i >= 0 && left > 0; i--) {
          const q = trail[i];
          const seg = Math.hypot(cx - q.x, cz - q.z);
          if (seg < .001) continue;
          if (seg >= left) {
            const t = left / seg;
            trailX = cx + (q.x - cx) * t; trailZ = cz + (q.z - cz) * t; left = 0;
          } else { trailX = q.x; trailZ = q.z; left -= seg; }
          cx = q.x; cz = q.z;
        }
      }
      // Keep to the explorer's side so the pet never sits inside the body.
      const rx = Math.cos(rot), rz = -Math.sin(rot);
      const targetX = trailX + rx * beside * .58;
      const bounce = pace > .4 ? Math.min(.13, pace * .018) * Math.abs(Math.sin(time * 7)) : 0;
      const targetY = p.y - (pose === 'land' ? 1.01 : 0) + model.hover + 0.09 * Math.sin(time * 3) + bounce;
      const targetZ = trailZ + rz * beside * .58;
      const gap = Math.hypot(targetX - model.root.position.x, targetZ - model.root.position.z);
      // Smooth pursuit during walking/running; snap safely after fast travel or large teleports.
      const jump = snap || gap > 12 || Math.abs(targetY - model.root.position.y) > 4;
      const blend = jump ? 1 : 1 - Math.exp(-Math.max(0, dt) * (gap > 2 ? 10 : 6));
      const fromX = model.root.position.x, fromZ = model.root.position.z;
      model.root.position.set(
        model.root.position.x + (targetX - model.root.position.x) * blend,
        model.root.position.y + (targetY - model.root.position.y) * blend,
        model.root.position.z + (targetZ - model.root.position.z) * blend,
      );
      if (jump) trail = [{ x: p.x, z: p.z }];
      // Never overlap the explorer when turning quickly in place.
      const offX = model.root.position.x - p.x, offZ = model.root.position.z - p.z;
      const off = Math.hypot(offX, offZ);
      if (off > .001 && off < .62) {
        const push = (.62 - off) / off;
        model.root.position.x += offX * push;
        model.root.position.z += offZ * push;
      }
      snap = false;
      // Face the way the pet travels; turn back to greet the explorer at rest.
      stillTime = jump || gap > .19 ? 0 : stillTime + dt;
      const idleTurn = Math.min(1, Math.max(0, (stillTime-.55)/.7));
      const moveX = model.root.position.x - fromX, moveZ = model.root.position.z - fromZ;
      const travelling = gap > .35 && Math.hypot(moveX, moveZ) > .002;
      const yaw = travelling ? Math.atan2(moveX, moveZ) : rot - idleTurn*2.37;
      const delta = yaw - model.root.rotation.y;
      model.root.rotation.y += Math.atan2(Math.sin(delta),Math.cos(delta)) *
        (jump ? 1 : 1-Math.exp(-9*dt));
      // Lean into fast movement and settle upright at rest.
      const leanTarget = pace > .4 ? Math.min(.18, pace * .02) : 0;
      lean += (leanTarget - lean) * (1 - Math.exp(-7 * Math.max(0, dt)));
      model.root.rotation.x = lean;
      model.flap(time + (pace > .4 ? Math.sin(time * 7) * .12 : 0));
      if (pendingLevel) {
        const level = pendingLevel;
        pendingLevel = 0;
        celebrateTime = LEVEL_MOMENT;
        showLevelToast(level);
      }
      if (celebrateTime > 0) {
        celebrateTime = Math.max(0, celebrateTime - dt);
        const k = 1 - celebrateTime / LEVEL_MOMENT;
        const beat = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k);
        model.root.scaling.setAll(1 + 0.38 * beat);
        const ease = 1 - (1 - k) * (1 - k);
        burstRoot.setEnabled(true);
        burstRoot.position.set(
          model.root.position.x,
          model.root.position.y + 0.45 + 0.9 * ease,
          model.root.position.z,
        );
        burstRoot.rotation.y = ease * 3.2;
        burstRoot.scaling.setAll(0.35 + 1.15 * ease);
        if (celebrateTime <= 0) {
          model.root.scaling.setAll(1);
          burstRoot.setEnabled(false);
        }
      }
    },
  };
}

export { GUIDE };
