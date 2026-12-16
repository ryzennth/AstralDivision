/**
 * Compatibility bridge ke Tactical Web Audio Sound Engine (src/lib/sfx.js).
 * Mempertahankan API lama sembari meneruskan seluruh suara ke playSfx(type).
 */
import {
  isSoundMuted,
  playSfx,
  setSoundMuted,
  subscribeSoundMuted,
  toggleSoundMuted,
} from '../lib/sfx.js';

export {
  isSoundMuted,
  playSfx,
  setSoundMuted,
  subscribeSoundMuted,
  toggleSoundMuted,
};

export function playMenuHover() {
  playSfx('menu_hover');
}

export function playCardHover() {
  playSfx('card_hover');
}

export function playCardSelect() {
  playSfx('tab_switch');
}

export function playCardDrop() {
  playSfx('card_drop');
}

export function playBuff() {
  playSfx('buff');
}

export function playDebuff() {
  playSfx('debuff');
}

export function playChaos() {
  playSfx('chaos');
}

export function playHit() {
  playSfx('attack_slash');
}

export function playUltimate() {
  playSfx('ultimate_cutin');
}
