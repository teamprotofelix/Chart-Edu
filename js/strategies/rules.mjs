import {observatory as O} from '../observatory/core.mjs';
const finite=Number.isFinite;
export const indicators=['SMA','EMA','RSI','MACD','ADX','ATR','ATR%','Supertrend','BB upper','BB lower','BB width','VWAP','Volume MA','Donchian high','Donchian low','ROC','Momentum'];
export const operators=['gt','lt','eq','crossAbove','crossBelow','between'];
const scalar=(kind,value)=>({kind,value});
export const price=(field='c',lag=0)=>({kind:'bar',field,lag});
export const ind=(id,period=20,lag=0)=>({kind:'indicator',id,period,lag});
export const num=value=>scalar('number',value);
export const cmp=(op,left,right,upper)=>({op,left,right,...(upper?{upper}:{})});
export const group=(op,...children)=>({op,children});
export function validateRule(root){
 let count=0;const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function operand(x){if(!obj(x))throw Error('잘못된 피연산자');
  if(x.kind==='number'&&finite(x.value)&&Math.abs(x.value)<=1e9)return;
  if(!Number.isInteger(x.lag)||x.lag<0||x.lag>200)throw Error('시차 0–200');
  if(x.kind==='bar'&&['o','h','l','c','v'].includes(x.field))return;
  if(x.kind==='indicator'&&indicators.includes(x.id)&&Number.isInteger(x.period)&&x.period>=2&&x.period<=200)return;
  throw Error('지원하지 않는 피연산자');
 }
 function walk(n,d){if(++count>64||d>8||!obj(n))throw Error('조건 깊이·개수 제한');
  if(['and','or','not'].includes(n.op)){if(!Array.isArray(n.children)||!n.children.length||n.children.length>16||(n.op==='not'&&n.children.length!==1))throw Error('조건 그룹 오류');n.children.forEach(c=>walk(c,d+1));return;}
  if(!operators.includes(n.op)||Object.hasOwn(n,'children'))throw Error('지원하지 않는 연산자 또는 구조');operand(n.left);operand(n.right);if(n.op==='between')operand(n.upper);
 }
 walk(root,0);return true;
}
export function evaluate(root,bars,index,legacy){
 validateRule(root);if(!Array.isArray(bars)||!Number.isInteger(index)||index<0||index>=bars.length)throw Error('평가 시점 오류');
 const prefix=bars.slice(0,index+1);const cache=new Map();
 const details=[];
 function val(x,i){if(i<0||prefix[i]?.partial)return null;if(x.kind==='number')return x.value;let j=i-x.lag;if(j<0||prefix[j]?.partial)return null;
  if(x.kind==='bar')return finite(prefix[j]?.[x.field])?prefix[j][x.field]:null;
  if(prefix.slice(0,j+1).some(b=>b.partial))return null;
  const key=x.id+':'+x.period;if(!cache.has(key))cache.set(key,O.indicator(x.id,prefix,x.period,legacy));
  const v=cache.get(key)[j];return finite(v)?v:null;
 }
 function walk(n){if(['and','or','not'].includes(n.op)){const values=n.children.map(walk);
  if(n.op==='not')return values[0]===null?null:!values[0];
  if(n.op==='and')return values.includes(false)?false:values.includes(null)?null:true;
  return values.includes(true)?true:values.includes(null)?null:false;}
 const a=val(n.left,index),b=val(n.right,index),u=n.op==='between'?val(n.upper,index):null;
 let result=null;
 if(a!==null&&b!==null){
  if(n.op==='gt')result=a>b;else if(n.op==='lt')result=a<b;else if(n.op==='eq')result=a===b;
  else if(n.op==='between'){if(u!==null&&b<=u)result=a>=b&&a<=u;}
  else{const p=val(n.left,index-1),q=val(n.right,index-1);if(p!==null&&q!==null)result=n.op==='crossAbove'?p<=q&&a>b:p>=q&&a<b;}
 }
 details.push({op:n.op,left:a,right:b,upper:u,result});return result;
 }
 const result=prefix[index].partial?null:walk(root);return {result,details,timestamp:prefix[index].t,evidenceStatus:'educational'};
}
const c=price(),v=price('v'),sma=ind('SMA'),high=ind('Donchian high',20,1),rsi=ind('RSI',14);
export const rules={
 'trend.ma-cross':cmp('crossAbove',ind('SMA',10),ind('SMA',30)),
 'trend.ma-stack':group('and',cmp('gt',ind('SMA',10),ind('SMA',20)),cmp('gt',ind('SMA',20),ind('SMA',50))),
 'trend.donchian':cmp('gt',c,high),
 'trend.supertrend':cmp('gt',c,ind('Supertrend',10)),
 'breakout.period-high':cmp('crossAbove',c,high),
 'breakout.volume-break':group('and',cmp('gt',c,high),cmp('gt',v,ind('Volume MA',20,1))),
 'pullback.ma-pull':group('and',cmp('gt',sma,ind('SMA',20,1)),cmp('crossAbove',c,sma)),
 'mean.rsi':cmp('crossAbove',rsi,num(30)),
 'mean.bollinger':cmp('crossAbove',c,ind('BB lower',20)),
 'mean.vwap-mean':cmp('crossAbove',c,ind('VWAP',20)),
 'intraday.vwap-reclaim':cmp('crossAbove',c,ind('VWAP',20)),
 'swing.contraction':cmp('lt',ind('BB width',20),ind('BB width',20,5))
};
export function validateDefinition(d){if(!d||d.schemaVersion!==1||typeof d.name!=='string'||!d.name.trim()||d.name.length>120)throw Error('전략 이름·버전 오류');validateRule(d.entry);return {schemaVersion:1,name:d.name,entry:JSON.parse(JSON.stringify(d.entry)),evidenceStatus:'educational'};}
