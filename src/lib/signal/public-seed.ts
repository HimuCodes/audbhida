/** User-facing organisms are fresh unless an explicit valid seed is supplied. */
export const freshSeed=()=>crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4,'0');
export function publicSeed(value:string|null,fresh:()=>string=freshSeed){return /^[\da-f]{4}$/i.test(value??'')?value!.toUpperCase():fresh();}
export function seededURL(input:URL){const url=new URL(input);url.searchParams.set('seed',publicSeed(url.searchParams.get('seed')));return url;}
