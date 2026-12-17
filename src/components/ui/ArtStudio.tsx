import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X,ImagePlus,RotateCcw,PackageOpen} from 'lucide-react';
import {artBook,bundle,pictures,parseBundle,readImage,savePictures} from '../../data/artBook';
import './artStudio.css';

const tabs=Array.from(new Set(artBook.map(a=>a.category)));
function encode(file:File){
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error('读图失败'));
    reader.readAsDataURL(file);
  })
}
export function ArtStudio({close}:{close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const target=useRef('');
  const [draft,update]=useState(pictures);
  const [search,find]=useState('');
  const [category,tab]=useState(tabs[0]);
  const [message,tell]=useState('');
  const [busy,lock]=useState(false);
  const [confirmExit,ask]=useState(false);
  const count=Object.keys(draft).length;
  const exit=()=>{if(!busy)draft===pictures?close():ask(true)};
  useEffect(()=>{
    const el=modal.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  const matched=artBook.filter(a=>search.trim()?(a.label+a.key).toLowerCase().includes(search.trim().toLowerCase()):a.category===category);
  function select(key=''){
    target.current=key;
    const picker=input.current!;
    picker.value='';
    picker.accept=key?'image/png,image/jpeg,image/webp':'.json';
    picker.click();
  }
  async function run(action:()=>Promise<void>){
    if(busy)return;
    lock(true);
    try{await action()}catch(e){tell(e instanceof Error?e.message:'无法读取文件，请检查文件格式')}finally{lock(false)}
  }
  function load(file:File|undefined,key:string){
    if(!file)return;
    void run(async()=>{
      if(!key){
        const data=await parseBundle(JSON.parse(await file.text()));
        update(data);tell('已读入整本素材册，应用后将替换当前自定义图。');
      }else{
        const src=await readImage(await encode(file));
        update({...draft,[key]:src});tell('已替换 '+artBook.find(a=>a.key===key)?.label+'，应用后生效。');
      }
    });
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(bundle(draft),null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='Lingfo-Art.json';link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    tell('已导出素材清单与全部自定义图。内置资源随游戏提供。');
  }
  return createPortal(<dialog className="art-studio" ref={modal} aria-label="安乐镇素材册" onCancel={e=>{e.preventDefault();confirmExit?ask(false):exit()}} onKeyDown={e=>{if(e.code==='F8'&&!e.repeat){e.preventDefault();e.stopPropagation();exit()}}}>
    <input ref={input} type="file" hidden onChange={e=>load(e.target.files?.[0],target.current)}/>
    <header><PackageOpen/><h2>安乐镇素材册</h2><small>{count} 张自定义图</small>
      <input placeholder="搜索全部名称或文件名" type="search" value={search} onChange={e=>find(e.target.value)}/>
      <button aria-label="关闭素材册" onClick={exit}><X size={17}/></button>
    </header>
    <main>
      <nav>{tabs.map(t=><button key={t} aria-pressed={t===category&&!search.trim()} onClick={()=>{tab(t);find('')}}>{t}<small>{artBook.filter(a=>a.category===t).length}</small></button>)}</nav>
      <section key={category+search}>
        {!matched.length&&<p>没有找到对应素材</p>}
        {matched.map(a=><article key={a.key} data-custom={!!draft[a.key]}>
          <button title={a.key} aria-label={'替换'+a.label} disabled={busy} onClick={()=>select(a.key)}
            onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0],a.key)}}>
            {draft[a.key]||a.defaultImage?<img draggable={false} src={draft[a.key]||a.defaultImage} alt=""/>:<ImagePlus size={28}/>}
            <span>{a.label}</span>
          </button>
          {draft[a.key]&&<button className="revert" title="恢复默认" aria-label={'恢复'+a.label} onClick={()=>{const next={...draft};delete next[a.key];update(next);tell('已恢复默认，应用后生效。')}}><RotateCcw size={14}/></button>}
        </article>)}
      </section>
    </main>
    <footer>
      {confirmExit?<><p>放弃未应用的更改？</p><button onClick={()=>ask(false)}>继续编辑</button><button onClick={close}>放弃更改</button></>:<>
      <p aria-live="polite">{busy?'处理中…':message||'点击或拖入 PNG、JPEG、WebP。应用后本机生效，导出可备份或换机。'}</p>
      <button disabled={busy} onClick={()=>select()}>导入素材包</button>
      <button disabled={busy} onClick={download}>导出素材包</button>
      <button disabled={busy||draft===pictures} className="apply" onClick={()=>run(()=>savePictures(draft))}>保存并应用</button>
      </>}
    </footer>
  </dialog>,document.body)
}
