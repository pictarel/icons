// The second ink of the portal: the color given to the accent layers of every icon and
// to the fields of the interface. One value per ink, used everywhere: its luminance
// stays between 0.21 and 0.27, so the ink text of a field passes 4.5:1 on it and an
// accent layer passes 3:1 on every paper, light or dark (checked by the unit tests).
// "one" is the single-ink print: the accent layers take the text color.
export const INKS = [
  { id: 'emerald', hex: '#00a06a', glyph: 'fingerprint', labels: { en: 'Emerald', fr: 'Émeraude' } },
  { id: 'cobalt', hex: '#3f7ef7', glyph: 'globe-language', labels: { en: 'Cobalt', fr: 'Cobalt' } },
  { id: 'violet', hex: '#9b6cf0', glyph: 'git-branch', labels: { en: 'Violet', fr: 'Violet' } },
  { id: 'raspberry', hex: '#ee4377', glyph: 'stethoscope', labels: { en: 'Raspberry', fr: 'Framboise' } },
  { id: 'vermilion', hex: '#f04e23', glyph: 'wallet', labels: { en: 'Vermilion', fr: 'Vermillon' } },
  { id: 'one', hex: '', glyph: 'shield-protection', labels: { en: 'One ink', fr: 'Une encre' } },
]
export const DEFAULT_INK = 'emerald'
export const inkHex = (id) => (INKS.find((i) => i.id === id) ?? INKS[0]).hex
