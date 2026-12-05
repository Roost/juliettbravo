import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {root} from '../catalog.mjs';
for(const test of ['model','cli','build-previews','exports','reels','audit','studio']){
 console.log('Checking',test);
 execFileSync(process.execPath,[path.join(root,'library/tests/'+test+'.mjs')],{cwd:root,stdio:'inherit'});
}
