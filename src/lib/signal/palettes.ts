import {sceneKind} from './scene-director.ts';
export interface ScenePalette {
  name: string; base: string; sky: string; light: string; ground: string;
  leaf: string; leafLight: string; signal: string; focal: string; ink: string;
  // Canonical glyph and structural SVG export colour roles.
  rose: string; mint: string; amber: string;
}
const palettes: Record<ReturnType<typeof sceneKind>, ScenePalette> = {
  'sky-bloom': {name: 'sky-bloom', base: '#75c6e3', sky: '#147db9', light: '#e8f6ee', ground: '#b8d8bf',
    leaf: '#164e3b', leafLight: '#8dbb58', signal: '#f7fcf6', focal: '#ef4c50', ink: '#203c45', rose: '#ef4c50', mint: '#a3c78b', amber: '#f5e8ac'},
  'botanical-blueprint': {name: 'botanical-blueprint', base: '#f3f5ef', sky: '#e5ede8', light: '#ffffff', ground: '#e5eddf',
    leaf: '#124c39', leafLight: '#8bb66a', signal: '#394b44', focal: '#c44d44', ink: '#273b35', rose: '#c44d44', mint: '#a1c4a1', amber: '#d6c58c'},
  'meadow-signal': {name: 'meadow-signal', base: '#a5d6e4', sky: '#479cc8', light: '#eff7df', ground: '#5b823d',
    leaf: '#305e37', leafLight: '#c0cf70', signal: '#f9fcf1', focal: '#5d88bd', ink: '#354b3b', rose: '#f5f2d6', mint: '#9db660', amber: '#f7edb5'},
};
export const paletteFor = (seed: string): ScenePalette => palettes[sceneKind(seed)];
