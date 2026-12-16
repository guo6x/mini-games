const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function boot(){
 const sandbox={Math,Set,Map,console,Date};sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['arcade-pressure-core.js','content/hangman.js','arcade-cortex.js'])vm.runInContext(read(f),sandbox,{filename:f});
 const finished=[];
 const api={ctx:{},fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a)};
 return {sandbox,finished,api};
}
const create=({sandbox,api})=>{const e=sandbox.ORBIT_CORTEX(api).hangman();e.mode='short';e.init();return e;};

test('hangman content keeps 60 words in three length tiers',()=>{
 const {sandbox}=boot(),pack=sandbox.ORBIT_CONTENT.hangman;
 assert.deepEqual(Object.keys(pack.modes),['short','medium','long']);
 const all=['short','medium','long'].flatMap(k=>pack.modes[k].words);
 assert.equal(all.length,60,'hangman must keep sixty words');
 assert.equal(new Set(all.map(w=>w[0])).size,60,'every hangman answer must be unique');
 for(const [word,clue] of all){
  assert.match(word,/^[A-Z]+$/,word+' must be typed in capitals');
  assert.ok(clue&&clue.length>=4,word+' needs a real clue');
 }
 assert.equal(pack.modes.short.words.length,20);
 assert.equal(pack.modes.medium.words.length,20);
 assert.equal(pack.modes.long.words.length,20);
});

test('solving five words settles with a rating and a full review of the last word',()=>{
 const {sandbox,api,finished}=boot(),e=create({sandbox,api});
 let guard=0;
 while(e.round<5&&guard++<10)for(const ch of new Set(e.answer))e.guess(ch);
 assert.equal(e.round,5,'five solved words must complete the run');
 assert.equal(finished.length,1,'the run must settle exactly once');
 const {m,d}=finished[0];
 assert.equal(m,'全部单词解码成功！');
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/,'a cleared run needs a real rating');
 assert.ok(d.lines.some(line=>/^正确词 [A-Z]+$/.test(line)),'the settlement must reveal the last answer word');
 assert.ok(d.lines.some(line=>line.startsWith('错猜字母')),'the settlement must list the wrong letters');
 assert.ok(d.lines.some(line=>/^剩余机会 \d+ \/ 8$/.test(line)),'the settlement must show the remaining chances');
 assert.ok(d.lines.some(line=>/^已用 \d+ 秒$/.test(line)),'the settlement must show the elapsed time');
});

test('eight wrong letters fail the run and review the answer, wrong letters and remaining chances',()=>{
 const {sandbox,api,finished}=boot(),e=create({sandbox,api});
 const wrong='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(ch=>!e.answer.includes(ch)).slice(0,8);
 wrong.forEach(ch=>e.guess(ch));
 assert.equal(e.wrong,8,'eight wrong letters must fill the error budget');
 assert.equal(e.wrongLetters.length,8,'every wrong letter must be recorded');
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/解码失败/);
 assert.equal(d.fail,true);
 assert.equal(d.rank,'D','a failed run must settle as D rank');
 assert.ok(d.lines.includes('正确词 '+e.answer),'the failure card must reveal the correct word');
 assert.ok(d.lines.includes('错猜字母 '+wrong.join(' ')),'the failure card must list every wrong letter');
 assert.ok(d.lines.includes('剩余机会 0 / 8'),'the failure card must report zero remaining chances');
});

test('the shared clock ends an idle hangman round with a rated failure',()=>{
 const {sandbox,api,finished}=boot(),e=create({sandbox,api});
 e.update(301);
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/解码超时/);
 assert.equal(d.fail,true);
 assert.equal(d.rank,'D');
 assert.ok(d.lines.includes('正确词 '+e.answer));
});

test('every hangman attempt is backed by the pressure kernel and a page script',()=>{
 const html=read('hangman.html');
 assert.ok(html.includes('content/hangman.js'));
 assert.ok(html.includes('arcade-pressure-core.js'));
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-cortex.js'),'the pressure kernel must load before the engine');
 const pressure=require('../arcade-pressure-core.js');
 assert.equal(pressure.pressureFor('hangman').mistakes,8);
 assert.equal(pressure.pressureFor('hangman').time,300);
 assert.match(read('arcade-cortex.js'),/settle\(false,'解码失败/,'the engine must use the reviewed settlement path');
});
