import { AbstractMesh, AnimationGroup, Scene, SceneLoader } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

type Motion = 'idle' | 'walk' | 'run';
type AvatarChoice = 'isla-chibi' | 'explorer' | 'farmer' | 'hoodie' | 'female-adventurer' | 'female-casual' | 'skater' | 'skater-female';

// New default avoids the temporary primitive-to-remote-GLB character swap on launch.
const STORAGE = 'isla-familia:character-v3';
const CHARACTERS: Record<AvatarChoice, { label: string; file: string; base?: string }> = {
  'isla-chibi': { label: 'Isla Familia Chibi (Original)', file: '' },
  explorer: { label: 'Island Explorer', file: 'Adventurer.glb', base: 'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/' },
  farmer: { label: 'Village Farmer', file: 'Farmer.glb', base: 'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/' },
  hoodie: { label: 'Casual Hoodie', file: 'Casual_Hoodie.glb', base: 'https://luanducate.github.io/Ducz.CharacterCreator/models/Male/' },
  'female-adventurer': { label: 'Island Adventurer', file: 'Adventurer.glb', base: 'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/' },
  'female-casual': { label: 'Village Casual', file: 'Casual.glb', base: 'https://luanducate.github.io/Ducz.CharacterCreator/models/Female/' },
  skater: { label: 'City Skater', file: 'avatar-skater.glb' },
  'skater-female': { label: 'City Skater (Female)', file: 'avatar-skater-female.glb' }
};

type Model = {
  root: AbstractMesh;
  groups: AnimationGroup[];
  actions: Record<Motion, AnimationGroup>;
};

/**
 * Quaternius CC0 outfits (via Ducz) plus Kenney CC0 fallback choices.
 * Only the selected GLB is downloaded. Never changes the movement collider.
 */
export function createAnimatedAvatar(scene: Scene, player: AbstractMesh): {
  update: (motion: Motion, dt: number) => void
} {
  const fallbackMeshes = player.getChildMeshes().slice();
  let model: Model | null = null;
  let currentMotion: Motion = 'idle';
  let active: AnimationGroup | null = null;
  let fadingFrom: AnimationGroup | null = null;
  let fadeProgress = 1;
  let loadId = 0;
  let choice: AvatarChoice = 'isla-chibi';
  let previousMotion: Motion = 'idle';
  let requestedMotion: Motion = 'idle';
  let lastLoadFailure = false;
  try {
    const stored = localStorage.getItem(STORAGE);
    if (stored && Object.prototype.hasOwnProperty.call(CHARACTERS, stored))
      choice = stored as AvatarChoice;
  } catch { /* browser storage may be unavailable */ }

  const panel = document.querySelector<HTMLElement>('#isla-settings-panel');
  const selector = document.createElement('select');
  selector.id = 'avatar-choice';
  for (const key of Object.keys(CHARACTERS) as AvatarChoice[]) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = CHARACTERS[key].label;
    selector.appendChild(option);
  }
  selector.value = choice;
  const status = document.createElement('div');
  status.className = 'avatar-load-status';
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Loading character…';
  if (panel) {
    const label = document.createElement('label');
    label.htmlFor = selector.id;
    label.textContent = 'Character';
    const before = panel.querySelector('p');
    panel.insertBefore(label, before);
    panel.insertBefore(selector, before);
    panel.insertBefore(status, before);
  }

  function stopAnimations(value: Model | null) {
    if (!value) return;
    value.groups.forEach(group => {
      group.stop();
      group.dispose();
    });
    value.root.dispose(false, true);
  }

  function changeMotion(next: Motion) {
    if (!model || (next === currentMotion && active)) return;
    const target = model.actions[next];
    if (!target) return;
    if (fadingFrom && fadingFrom !== active && fadingFrom !== target) fadingFrom.stop();
    if (active && active !== target) {
      fadingFrom = active;
      fadingFrom.setWeightForAllAnimatables(1);
    } else {
      fadingFrom = null;
    }
    if (!target.isStarted) target.start(true, next === 'run' ? 1.1 : 1);
    else target.speedRatio = next === 'run' ? 1.1 : 1;
    target.setWeightForAllAnimatables(fadingFrom ? 0 : 1);
    active = target;
    currentMotion = next;
    fadeProgress = fadingFrom ? 0 : 1;
  }

  async function load(selected: AvatarChoice) {
    const ticket = ++loadId;
    selector.disabled = true;
    status.textContent = 'Loading ' + CHARACTERS[selected].label + '…';
    try {
      // Built-in chibi is already visible at spawn: no network request,
      // placeholder flash, loading delay or surprise body-shape change.
      if (selected === 'isla-chibi') {
        stopAnimations(model);
        model = null;
        active = null;
        fadingFrom = null;
        currentMotion = 'idle';
        fallbackMeshes.forEach(mesh => mesh.setEnabled(true));
        choice = selected;
        selector.value = selected;
        try { localStorage.setItem(STORAGE, choice); } catch { /* private browsing */ }
        status.textContent = 'Original Isla Familia chibi · Ready';
        lastLoadFailure = false;
        return;
      }
      const result = await SceneLoader.ImportMeshAsync(
        '', CHARACTERS[selected].base ?? '/models/', CHARACTERS[selected].file, scene
      );
      const root = result.meshes[0];
      const groups = result.animationGroups;
      const idle = groups.find(g => g.name.toLowerCase() === 'idle');
      const walk = groups.find(g => g.name.toLowerCase() === 'walk');
      const run = groups.find(g => g.name.toLowerCase() === 'run');
      if (!root || !idle || !walk || !run) {
        groups.forEach(g => g.dispose());
        root?.dispose(false, true);
        throw new Error('Model lacks idle/walk/run animation groups');
      }
      if (ticket !== loadId) {
        groups.forEach(g => g.dispose());
        root.dispose(false, true);
        return;
      }
      groups.forEach(g => g.stop());
      const bounds = root.getHierarchyBoundingVectors();
      const height = Math.max(.05, bounds.max.y - bounds.min.y);
      const factor = 2.15 / height;
      root.scaling.scaleInPlace(factor);
      root.position.y = -1.07 - bounds.min.y * factor;
      root.parent = player;
      // Preserve avatar identity and animation while avoiding accidental interaction hits.
      root.getChildMeshes().forEach(mesh => { mesh.isPickable = false; mesh.checkCollisions = false; });

      stopAnimations(model);
      model = { root, groups, actions: { idle, walk, run } };
      active = null;
      fadingFrom = null;
      fadeProgress = 1;
      currentMotion = 'idle';
      changeMotion(requestedMotion);
      fallbackMeshes.forEach(mesh => mesh.setEnabled(false));
      choice = selected;
      try { localStorage.setItem(STORAGE, choice); } catch { /* no persistence */ }
      status.textContent = 'Character ready · Animated';
      lastLoadFailure = false;
    } catch (error) {
      console.warn('Animated character unavailable; keeping current avatar', error);
      selector.value = choice;
      status.textContent = 'Character download failed · Try again';
      lastLoadFailure = true;
      if (!model) fallbackMeshes.forEach(mesh => mesh.setEnabled(true));
    } finally {
      if (ticket === loadId) selector.disabled = false;
    }
  }

  selector.addEventListener('change', () => {
    const value = selector.value as AvatarChoice;
    if (Object.prototype.hasOwnProperty.call(CHARACTERS, value)) void load(value);
  });
  // Default original character is rendered immediately; optional licensed
  // animated outfits load only when a player deliberately chooses them.
  if (choice === 'isla-chibi') {
    selector.value = choice;
    status.textContent = 'Original Isla Familia chibi · Ready';
  } else {
    // A previously selected optional GLB should not first show the built-in
    // chibi for a few seconds then jump to a completely different body.
    fallbackMeshes.forEach(mesh => mesh.setEnabled(false));
    void load(choice);
  }


  return {
    update(motion: Motion, dt: number) {
      requestedMotion = motion;
      // Avoid needless animation state changes when walking or running steadily.
      if (motion !== previousMotion || !active) changeMotion(motion);
      previousMotion = motion;
      if (lastLoadFailure && model) lastLoadFailure = false;
      if (fadingFrom && active && fadeProgress < 1) {
        fadeProgress = Math.min(1, fadeProgress + dt / .16);
        const eased = fadeProgress * fadeProgress * (3 - 2 * fadeProgress);
        active.setWeightForAllAnimatables(eased);
        fadingFrom.setWeightForAllAnimatables(1 - eased);
        if (fadeProgress >= 1) {
          fadingFrom.stop();
          fadingFrom = null;
        }
      }
    }
  };
}
