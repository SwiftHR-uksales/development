/** Collect authorised report rows without assuming the API's maximum page size.
 * @template T
 * @param {(from:number,to:number)=>PromiseLike<{data:T[]|null,error:unknown,count?:number|null}>} read
 */
export async function collectRows(read){/** @type {T[]} */const rows=[];let offset=0;while(offset<100000){const page=await read(offset,offset+499);if(page.error)return {data:null,error:page.error};if(!page.data?.length)return {data:rows,error:null};rows.push(...page.data);offset+=page.data.length;if(page.count!=null&&offset>=page.count)return {data:rows,error:null};}return {data:null,error:{message:'This report exceeds the safe row limit. Choose a shorter range.'}};}
