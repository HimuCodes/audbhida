// Four static colour readings of Himu's new four-panel canopy reference.
// These are art-directed material colours, not a simulated sun or scattering pass.
export const COLORWAYS = Object.freeze({
  daylight: { name: 'Clear light', background: '#6da4be', shadow: [38, 80, 57], body: [100, 144, 65], light: [186, 210, 104], accent: [205, 151, 132], accentShadow: [138, 85, 80], accentLight: [239, 202, 170], accentFraction: .055, wood: ['#486863', '#293f34', '#203a32'] },
  amber: { name: 'Amber canopy', background: '#a5bdc4', shadow: [43, 68, 58], body: [115, 134, 73], light: [199, 202, 122], accent: [181, 112, 78], accentShadow: [112, 64, 50], accentLight: [231, 176, 120], accentFraction: .24, wood: ['#4a625b', '#2b3b31', '#24372e'] },
  blush: { name: 'Blush air', background: '#adcbd5', shadow: [49, 82, 66], body: [125, 158, 84], light: [205, 217, 143], accent: [215, 157, 157], accentShadow: [156, 104, 114], accentLight: [244, 213, 188], accentFraction: .17, wood: ['#54736c', '#34483c', '#2c4237'] },
  azure: { name: 'Deep blue', background: '#518aa6', shadow: [30, 69, 57], body: [109, 147, 65], light: [207, 212, 107], accent: [202, 126, 81], accentShadow: [125, 70, 49], accentLight: [238, 187, 122], accentFraction: .15, wood: ['#3a5b59', '#223d32', '#1c352e'] },
});
export const COLORWAY_IDS = Object.freeze(Object.keys(COLORWAYS));
export const normalizeColorway = value => Object.hasOwn(COLORWAYS, value) ? value : 'daylight';
