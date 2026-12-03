export function Avatar({name,large=false}:{name:string;large?:boolean}) {
 const initials=name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
 const tone=Array.from(name).reduce((sum,c)=>sum+c.charCodeAt(0),0)%4;
 return <span aria-hidden="true" className={`avatar avatar-${tone}${large?' avatar-large':''}`}>{initials||'RF'}</span>;
}
export function Person({name}:{name:string}) {return <span className="person"><Avatar name={name}/><span>{name}</span></span>}
