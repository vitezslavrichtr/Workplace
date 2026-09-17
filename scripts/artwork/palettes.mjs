/**
 * Palettes for generated placeholder artwork.
 *
 * These belong to the ARTWORK, not to the site chrome — the site itself stays
 * black / bone / grey and lets the work carry the colour. None of these are
 * claimed to be any real client's brand colours.
 */

export const PALETTES = {
  acid: { bg: '#0A0B0A', ink: '#F1F0EA', accent: '#C6F135', muted: '#1A1C19', shade: '#2A2D27' },
  ember: { bg: '#0B0908', ink: '#F4F0EA', accent: '#FF3B1E', muted: '#1B1614', shade: '#2C2320' },
  ice: { bg: '#06090D', ink: '#EAF1F6', accent: '#4FA8F5', muted: '#101820', shade: '#1B2733' },
  amber: { bg: '#0C0A07', ink: '#F5F1E8', accent: '#FFAE1A', muted: '#1C1711', shade: '#2E2517' },
  cobalt: { bg: '#07080E', ink: '#ECEEF6', accent: '#2C48FF', muted: '#121420', shade: '#1D2033' },
  bone: { bg: '#EDEBE4', ink: '#0B0B0C', accent: '#0B0B0C', muted: '#DCD9D0', shade: '#C6C2B7' },
  chalk: { bg: '#E6E3DA', ink: '#111112', accent: '#D9310F', muted: '#D4D0C5', shade: '#B9B4A7' },
  steel: { bg: '#0D0F11', ink: '#E8EBED', accent: '#8B97A1', muted: '#15181B', shade: '#212629' },
}

export const paletteNames = Object.keys(PALETTES)

export function palette(name) {
  const p = PALETTES[name]
  if (!p) throw new Error(`Unknown palette "${name}". Known: ${paletteNames.join(', ')}`)
  return p
}
