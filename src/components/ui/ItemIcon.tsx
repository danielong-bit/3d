import {picture} from '../../data/artBook';
import {itemDrawing} from '../../data/itemDrawing';
export function ItemIcon({id,size}:{id:string,size:number}) {
  const key='items/'+id;
  const fallback=itemDrawing(id);
  return <img key={key} draggable={false} alt="" width={size} height={size}
    style={{objectFit:'contain',width:size,height:size,filter:'drop-shadow(0 2px 2px #0009)'}}
    src={picture(key,'lingfoArt' in globalThis?fallback:'./assets/'+key+'.png')}
    onError={e=>{if(e.currentTarget.src!==fallback)e.currentTarget.src=fallback}}/>;
}
