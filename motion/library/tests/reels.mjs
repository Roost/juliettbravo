import path from 'node:path';
import assert from 'node:assert/strict';
import {active,root} from '../catalog.mjs';
import {exec} from '../api.mjs';
let clips=0;
for(const m of active)for(const v of m.variants){
 const file=path.join(root,v.preview);
 const stream=JSON.parse((await exec('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',file])).stdout).streams[0];
 const n=Number(stream.nb_frames);assert.equal(n,Math.round(m.defaults.duration*25));
 const {stdout}=await exec('ffmpeg',['-v','error','-i',file,'-vf',`select=eq(n\\,0)+eq(n\\,${Math.floor(n/2)})+eq(n\\,${n-1}),scale=144:80,format=rgb24`,'-vsync','0','-f','rawvideo','pipe:1'],{encoding:'buffer'});
 const len=144*80*3;assert.equal(stdout.length,len*3);
 const first=stdout.subarray(0,len),middle=stdout.subarray(len,2*len),last=stdout.subarray(2*len);
 assert(!middle.equals(first)&&!middle.equals(last),m.id+' missing entry or exit');
 clips++;
}
console.log(clips,'review clips decoded; start, hold and final frames checked.');
