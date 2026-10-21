import {stream} from '../signal/prng.ts';

export interface BirdPose {x: number; y: number; z: number; heading: number; wingAngle: number;}

/** Sparse, seed-addressed passes share the scene clock, including its pauses. */
export function birdsAt(time: number,seed='memory-study'): BirdPose[] {
  if(!Number.isFinite(time)||time<0)return [];
  const cycle=Math.floor(time/36),r=stream(seed,'memory-birds',cycle);
  const start=cycle*36+(cycle===0?6:6+r()*9),duration=5.8+r()*1.4;
  const right=r()<.5,count=r()<.25?2:1,height=.95+r()*.2;
  const fromZ=-.75+r()*.25,rise=.35+r()*.35,phase=r()*Math.PI*2;
  const birds: BirdPose[]=[];
  for(let i=0;i<count;i++) {
    const age=time-start-i*.65,t=age/duration;
    if(t<0||t>1)continue;
    const dx=right?5.2:-5.2;
    // A brief glide between short groups of wingbeats.
    const beat=Math.sin(age*17+phase+i*.8),effort=.2+.8*Math.max(0,Math.sin(age*1.4+.6));
    birds.push({x:(right?-2.6:2.6)+dx*t,y:height+i*.12,z:fromZ+rise*t-i*.11,
      heading:Math.atan2(rise,dx),wingAngle:beat*.63*effort});
  }
  return birds;
}

/** A solid bird mesh: body, swept wings, tail and beak. Only casts shadows. */
export function createBird() {
  const data: number[]=[];
  type Point=[number,number,number,number]; // xyz + wing flex
  const triangle=(a: Point,b: Point,c: Point)=>data.push(...a,...b,...c);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    triangle([0,0,0,0],[Math.cos(a)*.083,Math.sin(a)*.006,Math.sin(a)*.025,0],
      [Math.cos(b)*.083,Math.sin(b)*.006,Math.sin(b)*.025,0]);
  }
  for(const side of [-1,1]) {
    const outline: Point[]=[
      [.035,0,.018*side,0],[.044,0,.065*side,.18],[.016,0,.15*side,.64],
      [-.035,0,.23*side,1],[-.056,0,.215*side,1],[-.038,0,.127*side,.58],
      [-.073,0,.071*side,.2],[-.043,0,.021*side,0],
    ];
    for(let i=1;i<outline.length-1;i++)triangle(outline[0],outline[i],outline[i+1]);
  }
  triangle([-.065,0,-.016,0],[-.128,0,-.038,0],[-.104,0,0,0]);
  triangle([-.065,0,.016,0],[-.104,0,0,0],[-.128,0,.038,0]);
  triangle([.067,0,-.015,0],[.112,0,0,0],[.067,0,.015,0]);
  return new Float32Array(data);
}
