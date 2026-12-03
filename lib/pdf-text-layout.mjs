// Reconstruct visual rows rather than relying on PDF drawing/stream order.
export function pdfTextRows(items){
 const rows=[];
 for(const item of items){if(!('str' in item)||!item.str.trim())continue;const x=Number(item.transform?.[4]||0),y=Number(item.transform?.[5]||0),height=Math.max(4,Math.abs(Number(item.height||item.transform?.[3]||10)));let row=rows.find(r=>Math.abs(r.y-y)<=Math.min(3,height*.3));if(!row){row={y,items:[]};rows.push(row);}row.items.push({x,text:item.str,width:Number(item.width||0)});}
 return rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map((item,i,list)=>{const previous=list[i-1];return (previous&&item.x-previous.x-previous.width>45?' | ':i?' ':'')+item.text;}).join('')).join('\n');
}
