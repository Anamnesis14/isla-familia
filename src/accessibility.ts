/** Accessibility settings helpers. Keep options simple and safe. */

export type A11ySettings = { reducedMotion: boolean; highContrast: boolean; textScale: number; joystickLeft: boolean };

export const DEFAULT_A11Y: A11ySettings = { reducedMotion: false, highContrast: false, textScale: 1, joystickLeft: false };

export function clampTextScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1.4, Math.max(0.9, value));
}

export function updateA11y(settings: A11ySettings, patch: Partial<A11ySettings>): A11ySettings {
  const next = { ...settings, ...patch };
  next.textScale = clampTextScale(next.textScale);
  return next;
}

export function motionFactor(settings: A11ySettings): number {
  return settings.reducedMotion ? 0 : 1;
}
