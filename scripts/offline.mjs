import {build} from 'vite';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';

// One local file, independent of the regular VibeHub build and its chunk graph.
const {output}=await build({
  configFile:false,
  base:'./',
  build:{write:false,copyPublicDir:false,modulePreload:false,
    rollupOptions:{output:{inlineDynamicImports:true}}},
});
const files={};
for(const dir of ['art','materials','audio']){
  for(const name of await readdir('public/'+dir)){
    if(!/\.(webp|wav)$/.test(name))continue;
    const key=dir+'/'+name;
    const type=name.endsWith('.wav')?'audio/wav':'image/webp';
    files[key]='data:'+type+';base64,'+(await readFile('public/'+key)).toString('base64');
  }
}
const inline=path=>{
  if(!files[path])throw new Error('Missing public asset '+path);
  return files[path];
};
const css=output.find(item=>item.fileName.endsWith('.css')).source
  .replace(/url\(["']?(?:\.\.\/|\.\/|\/)?([^"')]+)["']?\)/g,(_,path)=>'url('+inline(path)+')');
const chunks=output.filter(item=>item.type==='chunk');
if(chunks.length!==1)throw new Error('Expected one self-contained game script');
const license=await readFile('node_modules/three/LICENSE','utf8');
const game=chunks[0].code.replace(/<\/script/gi,'<\\/script');
const data=JSON.stringify(files).replaceAll('<','\\u003c');
const html=output.find(item=>item.fileName==='index.html').source
  .replace(/<link rel="(?:preload|modulepreload)"[^>]*>/g,'')
  .replace(/(?:\.\/)?art\/[\w-]+\.webp/g,path=>inline(path.replace(/^\.\//,'')))
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module"[^>]*><\/script>/,()=>
    '<!--\n'+license+'\n-->\n<script type="module">\nglobalThis.sunfallBundle='+data+';\n'+game+'\n</script>');
await mkdir('artifacts',{recursive:true});
const target='artifacts/后羿射日.html';
await writeFile(target,html);
console.log(target+'  '+(Buffer.byteLength(html)/1048576).toFixed(1)+' MiB');
