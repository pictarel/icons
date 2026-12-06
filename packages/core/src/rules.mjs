// Variant rules that go beyond the SVG contract: accent marking and fills, per
// drawn variant and per generated variant. Shared by the repository check and by
// the delivery validator, so a contribution is judged exactly like the masters.

/**
 * @param {Array<{paint: string, tone?: string}>} layers normalized layers
 * @param {{ variant: string, drawing: { generated?: object }, collection: { meta: object } }} ctx
 * @returns {string[]} errors
 */
export function drawingRuleErrors(layers, { variant, drawing, collection }) {
  const errors = []
  const generated = drawing?.generated ?? {}
  const drawn = collection.meta.variants?.drawn?.[variant] ?? {}
  const boldRule = collection.meta.variants?.generated?.bold ?? {}
  const accent = layers.filter((l) => l.tone === 'accent').length
  const fills = layers.filter((l) => l.paint === 'fill').length
  if (accent === layers.length) errors.push('every layer is accent: at least one layer must stay primary')
  if (variant === 'default') {
    if (generated.accent && accent === 0) errors.push('this concept has an accent mode: mark at least one accent layer')
    if (generated.pulse && accent === 0) errors.push('the pulse animates the accent layer: mark one')
    if (!generated.accent && accent > 0) errors.push('accent layers are marked but the concept declares no accent mode')
    if (generated.bold && boldRule.fill === false && fills > 0) errors.push('glyph with a generated bold weight: strokes only, no fill')
  } else {
    if (drawn.accent === false && accent > 0) errors.push(`--${variant} variant has no accent: the color comes from the state, remove the accent marking`)
    if (drawn.fill === false && fills > 0) errors.push(`--${variant} variant: strokes only, no fill`)
  }
  return errors
}
