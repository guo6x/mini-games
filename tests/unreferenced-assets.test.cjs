const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const skipDirs=new Set(['node_modules','.git','artifacts','.trae']);
const textExts=new Set(['.html','.js','.cjs','.mjs','.yml','.yaml','.md','.json']);
const assetExts=new Set(['.js','.css']);
function walk(dir,out){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(skipDirs.has(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())walk(full,out);else out.push(full);
 }
 return out;
}
/* Any JS/CSS in the repo must be reachable from a page, a workflow, a test or a live asset.
   Dead implementations and their helper clusters are rejected before they reach the browser. */
test('every shipped JS and CSS asset is referenced by a live file',()=>{
 const files=walk(root,[]);
 const assets=new Set(),texts=new Map();
 for(const file of files){
  const rel=path.relative(root,file).split(path.sep).join('/');
  const ext=path.extname(file);
  if(assetExts.has(ext))assets.add(rel);
  if(textExts.has(ext)&&fs.statSync(file).size<2e6)texts.set(rel,fs.readFileSync(file,'utf8'));
 }
 const token=/[A-Za-z0-9_./-]+\.(?:js|css)/g;
 const normalize=t=>t.replace(/^(\.\/)+/,'').replace(/^\/+/,'');
 const refs=new Map();
 for(const [rel,text] of texts){
  const hits=new Set();
  for(const match of text.matchAll(token)){
   const target=normalize(match[0]);
   if(assets.has(target))hits.add(target);
  }
  refs.set(rel,hits);
 }
 const queue=[],live=new Set();
 for(const [rel,hits] of refs)if(!assets.has(rel))for(const target of hits)queue.push(target);
 while(queue.length){
  const asset=queue.pop();
  if(live.has(asset))continue;
  live.add(asset);
  for(const next of refs.get(asset)||[])if(!live.has(next))queue.push(next);
 }
 const orphaned=[...assets].filter(asset=>!live.has(asset)).sort();
 assert.deepEqual(orphaned,[],'Unreferenced JS/CSS shipped in the repo:\n'+orphaned.join('\n'));
 assert.ok(assets.size>0,'the asset scan must find JS/CSS files');
});
