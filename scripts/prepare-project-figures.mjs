import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {crc32,deflateRawSync} from 'node:zlib';
import path from 'node:path';
const root='packages/project-anatomy';
const result=spawnSync(process.execPath,[`${root}/build.mjs`],{stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>e.isDirectory()?(e.name==='node_modules'||e.name.startsWith('.')?[]:walk(path.join(dir,e.name))):e.name.endsWith('.zip')||e.name.startsWith('.')?[]:[path.join(dir,e.name)]);
const local=[],central=[];let offset=0;
for(const file of walk(root)){
 const name=Buffer.from(path.relative(root,file).replaceAll('\\','/')),data=readFileSync(file),compressed=deflateRawSync(data),crc=crc32(data);
 const header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt16LE(8,8);header.writeUInt16LE(33,12);header.writeUInt32LE(crc,14);header.writeUInt32LE(compressed.length,18);header.writeUInt32LE(data.length,22);header.writeUInt16LE(name.length,26);
 const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);header.copy(entry,6,4,28);entry.writeUInt32LE(offset,42);
 local.push(header,name,compressed);central.push(entry,name);offset+=header.length+name.length+compressed.length;
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length/2,8);end.writeUInt16LE(central.length/2,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
const zip=Buffer.concat([...local,directory,end]);writeFileSync(`${root}/project-anatomy.zip`,zip);
console.log(`Prepared internal SVGs and portable archive (${zip.length} bytes).`);
