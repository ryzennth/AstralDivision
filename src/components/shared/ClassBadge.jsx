import { Crosshair, HeartHandshake, Shield, Skull, Swords } from 'lucide-react';
import { getCharacterClass } from '../../data/characters.js';

const CLASS_ICONS = {
  vanguard: Shield,
  striker: Swords,
  executor: Skull,
  support: HeartHandshake,
  tactician: Crosshair,
};

export default function ClassBadge({
  character,
  roleClass,
  size = 'sm',
  showRoleSubtitle = false,
}) {
  const meta = getCharacterClass(roleClass ? { roleClass } : character);
  const Icon = CLASS_ICONS[meta.id] || Swords;

  if (size === 'xs') {
    return (
      <span
        title={`${meta.label} (${meta.roleLabel})`}
        className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[9.5px] font-bold leading-none ${meta.badgeClass}`}
      >
        <Icon className="h-2.5 w-2.5 shrink-0" />
        <span>{meta.label}</span>
      </span>
    );
  }

  return (
    <span
      title={meta.roleLabel}
      className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold leading-none ${meta.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.label}</span>
      {showRoleSubtitle && (
        <span className="opacity-75">· {meta.roleLabel}</span>
      )}
    </span>
  );
}
