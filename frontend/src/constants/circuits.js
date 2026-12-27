/**
 * Shared circuit constants and helpers, used by the dashboard and the public pages.
 */

// Themes a circuit can have. The ids must match CIRCUIT_TAGS in the backend model (Circuit.ts).
// To add a theme: add it here AND in the backend list.
export const CIRCUIT_TAGS = [
  { id: 'nature-faune', label: 'Nature & faune' },
  { id: 'randonnee', label: 'Randonnée' },
  { id: 'plages-iles', label: 'Plages & îles' },
  { id: 'culture', label: 'Culture' },
];

const TAG_LABELS = Object.fromEntries(CIRCUIT_TAGS.map((tag) => [tag.id, tag.label]));

// 'plages-iles' -> 'Plages & îles'
export function getTagLabel(id) {
  return TAG_LABELS[id] ?? id;
}

// 10 -> '10 jours / 9 nuits'
export function formatDuration(days) {
  if (!days || days < 1) return 'Durée à définir';
  const nights = days - 1;
  return `${days} jour${days > 1 ? 's' : ''} / ${nights} nuit${nights > 1 ? 's' : ''}`;
}
