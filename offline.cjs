const fs=require('node:fs');
const read=f=>fs.readFileSync('dist/assets/'+f);
const list=fs.readdirSync('dist/assets');
let js=read(list.find(f=>f.endsWith('.js'))).toString();
const embeds={};
js=js.replace(/new URL\([`"']([\w.-]+\.(png|jpg))[`"'],import.meta.url\).href/g,(_,file,ext)=>{
  embeds[file]='data:image/'+(ext==='jpg'?'jpeg':'png')+';base64,'+read(file).toString('base64');
  return 'globalThis.lingfoArt['+JSON.stringify(file)+']'
});
if(Object.keys(embeds).length<10)throw Error('Image bundling failed');
let html=fs.readFileSync('dist/index.html','utf8').replace(/<script type="module"[^>]*><\/script>/,'').replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+read(list.find(f=>f.endsWith('.css')))+'</style>');
html=html.replace('</body>',()=>'<script type="module">globalThis.lingfoArt='+JSON.stringify(embeds)+';\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script></body>');
fs.writeFileSync(process.argv[2]||'../../outputs/Lingfo.html',html);
console.log('Offline',html.length,Object.keys(embeds).length);
