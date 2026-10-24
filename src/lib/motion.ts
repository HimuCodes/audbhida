/** UI timing only; musical scheduling retains the Web Audio clock. */
export const motionEasing = 'cubic-bezier(.16,1,.3,1)';
export const motionDuration = { response: 320, artwork: 450, expansion: 650, page: 240 } as const;
export const approach = (elapsed: number, response: number): number => 1 - Math.exp(-elapsed / response);
