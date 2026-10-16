// Manual preparation only. CI consumes committed peaks and never invokes FFmpeg.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
const files=new Set();
for(const[dir,key]of[['src/content/sound','preview'],['src/content/drawer','href']])for(const file of readdirSync(dir)){
  const text=readFileSync(`${dir}/${file}`,'utf8');
  const source=text.match(new RegExp(`^${key}: ['"]?([^'"\\r\\n]+)`,'m'))?.[1];
  if(source&&/\.(mp3|wav|ogg)$/.test(source))files.add(source);
}
const data=[...files].sort().map(file=>{
  const original=readFileSync(`public${file}`),result=spawnSync(ffmpeg,['-v','error','-i',`public${file}`,'-ac','1','-ar','8000','-f','f32le','pipe:1'],{maxBuffer:64*1024*1024});
  if(result.status)throw Error(result.stderr.toString());
  const view=new DataView(result.stdout.buffer,result.stdout.byteOffset,result.stdout.byteLength),count=view.byteLength/4,peaks=Array(64).fill(0);
  for(let i=0;i<count;i++){const bin=Math.min(63,Math.floor(i/count*64));peaks[bin]=Math.max(peaks[bin],Math.abs(view.getFloat32(i*4,true)));}
  const max=Math.max(...peaks)||1;
  return{file,sha256:createHash('sha256').update(original).digest('hex'),seconds:Number((count/8000).toFixed(3)),peaks:peaks.map(value=>Number((value/max).toFixed(4)))};
});
writeFileSync('src/data/waveforms.json',JSON.stringify(data,null,2)+'\n');console.log(`Prepared ${data.length} real 64-peak waveforms.`);
