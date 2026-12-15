
export function dailySeries(s=0,seed=123,years=5){
 if(!Number.isInteger(s)||s<0||s>19||!Number.isInteger(seed)||!Number.isInteger(years)||years<1||years>10)throw Error('일봉 설정 오류');
 let state=(seed>>>0)||1,p=100;const rnd=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;};
 const rows=[],start=Date.UTC(2019,0,1),end=Date.UTC(2019+years,0,1);
 for(let t=start;t<end;t+=86400000){if([0,6].includes(new Date(t).getUTCDay()))continue;const u=(t-start)/(end-start),wave=Math.sin(u*8*Math.PI),drift=[.001,-.001,.003,-.003,0,0,wave>0?.003:-.001,wave>0?.001:-.003,u<.5?0:.002,u<.5?0:-.002,u<.45?0:u<.58?.004:-.002,u<.45?0:u<.58?-.004:.002,u<.5?.002:-.001,-wave*.002,wave*.002,0,.002,.001,u<.5?.001:-.001,u<.5?-.001:.001][s],noise=s===4?.002:s===5?.025:s===15?(u<.55?.002:.025):.012,o=p*Math.exp((rnd()-.5)*.006),c=o*Math.exp(drift+(rnd()-.5)*noise*2),h=Math.max(o,c)*(1+.001+rnd()*.01),l=Math.min(o,c)*(1-.001-rnd()*.01),v=Math.round((100000+rnd()*100000+Math.abs(c/o-1)*10000000)*(s===16?1+3*u:s===17?2-u:1));rows.push({t,o,h,l,c,v,resolution:'D'});p=c;}
 return rows;
}
export function resolution(rows){return rows[0]?.resolution==='D'?'D':'1';}
const dayMs=86400000, session=390*60000;
export function observedEnd(row){return row.last+(row.resolution==='D'?session:60000);}
export function weekdayCount(from,to){let n=0;for(let t=from;t<to;t+=dayMs)if(![0,6].includes(new Date(t).getUTCDay()))n++;return n;}
export function aggregateDaily(rows,tf,asOf=Infinity){
 if(!['D','W','M'].includes(tf))return [];
 const result=[];let current=null;
 for(const b of rows){if(b.t+session>asOf)break;const dt=new Date(b.t);if(b.t%dayMs!==0||[0,6].includes(dt.getUTCDay())||b.resolution!=='D')throw Error('가상 일봉 날짜 오류');
 let key=b.t,until=b.t+dayMs;if(tf==='W'){key=b.t-((dt.getUTCDay()+6)%7)*dayMs;until=key+7*dayMs;}else if(tf==='M'){key=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth(),1);until=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,1);}
 let last=until-dayMs;while([0,6].includes(new Date(last).getUTCDay()))last-=dayMs;const end=last+session;
 if(!current||current.t!==key){if(current)result.push(current);current={...b,t:key,end,until,last:b.t,observations:1};}
 else{current.h=Math.max(current.h,b.h);current.l=Math.min(current.l,b.l);current.c=b.c;current.v=current.v===null||b.v===null?null:current.v+b.v;current.last=b.t;current.observations++;}
 }if(current)result.push(current);
 const cutoff=Math.min(asOf,(rows.at(-1)?.t??0)+session);
 return result.map(b=>({...b,partial:b.end>cutoff||b.observations!==weekdayCount(b.t,b.until)}));
}
