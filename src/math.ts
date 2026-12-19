export function quadratic(a:number,b:number,c:number,x:number):number{return a*x*x+b*x+c}
export function vertex(a:number,b:number,c:number):[number,number]|null{if(a===0)return null;const x=-b/(2*a);return [x,quadratic(a,b,c,x)]}
