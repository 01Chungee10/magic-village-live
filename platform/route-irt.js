// Local Bayesian IRT for the new collections. Fixed unit slope, fixed chance
// floor and editorial item locations, not population-calibrated test scores.
// Each subject AND collection has a separate scale. Do not pool these with
// the 8,474-item school bank or compare them between children.
export const VERSION='route-eap-v1';
const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
export function probability(theta,{b,c=0}){
 if(!Number.isFinite(theta)||!Number.isFinite(b)||!Number.isFinite(c)||c<0||c>.5)return null;
 return c+(1-c)/(1+Math.exp(clip(b-theta,-32,32)));
}
// Integrate the posterior on a log scale to avoid underflow on long histories.
export function posterior(rows){
 const items=rows.filter(a=>typeof a.correct==='boolean'&&probability(0,a)!==null);
 const grid=[];
 let peak=-Infinity;
 for(let j=-64;j<=64;j++){
   const theta=j/8;
   let logWeight=-.5*(theta/1.35)**2;
   for(const a of items){
     const p=probability(theta,a);
     logWeight+=a.correct?Math.log(p):Math.log1p(-p);
   }
   grid.push([theta,logWeight]);peak=Math.max(peak,logWeight);
 }
 let s=0,x=0,x2=0;
 for(const [t,l] of grid){const w=Math.exp(l-peak);s+=w;x+=w*t;x2+=w*t*t}
 const theta=x/s;
 const variance=Math.max(0,x2/s-theta*theta);
 return {grid:grid.map(([t,l])=>[t,Math.exp(l-peak)/s]),theta,variance,n:items.length};
}
export function estimate(rows){
 if(!rows.length)return {theta:0,n:0,uncertainty:1.35};
 const {theta,variance,n}=posterior(rows);
 return {theta:+theta.toFixed(4),n,uncertainty:n?+Math.sqrt(variance).toFixed(4):1.35};
}

// Expected reduction in posterior variance for a binary item, divided by
// the current variance. By total variance this is Cov(theta,p)^2/(P*(1-P)*V).
// A candidate with high guessing probability can yield less evidence even
// when its chance of success matches that of a constructed response.
export function informationGain(belief,item){
 if(!(belief?.variance>0)||probability(0,item)==null)return 0;
 let chance=0,covariance=0;
 for(const [t,w] of belief.grid){
  const wp=w*probability(t,item);
  chance+=wp;covariance+=(t-belief.theta)*wp;
 }
 const d=chance*(1-chance)*belief.variance;
 return d>1e-12?clip(covariance*covariance/d,0,1):0;
}
export function rank(model,items,seen={},target=.72,belief=null){
 if(!items.length)return undefined;
 // Seek an attainable challenge. Prefer a fresh question if a similar one
 // is available, and use item information only as a small tie breaker.
 const goal=clip(target+(model.uncertainty>1?.045:0),.55,.88);
 const score=item=>{
   const p=probability(model.theta,item);
   if(p==null)return Infinity;
   const slope=(p-(item.c||0))*(1-p)/(1-(item.c||0));
   const info=slope*slope/(p*(1-p));
   const rep=seen[item.itemId]?.answers||0;
   const value=belief?.n ? .35*informationGain(belief,item) : .07*info;
  return Math.abs(p-goal)+Math.min(3,rep)*.065-value+(item.penalty||0);
 };
 let best=items[0],loss=score(best);
 for(const q of items.slice(1)){
   const candidate=score(q);
   if(candidate<loss){best=q;loss=candidate}
 }
 return best;
}
export function chance(item){
 if(item.answer!==undefined)return 0;
 if(item.order)return 1/item.order.reduce((v,_,i)=>v*(i+1),1);
 const n=item.choices.length;
 return item.pick===2?2/(n*(n-1)):1/n;
}
const challenge={
 'ma-count':-.25,'ma-compare':-.15,'ma-split':0,'ma-add':.15,'ma-times':.3,'ma-box':.43,
 'ma-shape':-.18,'ma-space':.12,'ma-time':.2,'ma-data':.16,'ma-pattern':.06,'ma-measure':.13,
 'kr-sound':-.25,'kr-words':-.05,'kr-story':.12,'kr-clues':.4,'kr-talk':.05,
 'en-sound':-.15,'en-words':-.2,'en-action':.15,'en-story':.35,
 'hj-world':-.15,'hj-way':0,'hj-life':.25,'lf-nature':-.22,'lf-lab':.2,'lf-town':-.12,'lf-move':.04,'lf-care':.15
};
export const earlySubject=id=>({ma:'math',kr:'korean',lf:'life',en:'english',hj:'hanja'})[id.split('-')[0]];
export function earlyItem(key,n,slot){
 const q=n.items[slot];
 const b=[-1.55,-.28,.92][n.g]+(challenge[n.p.id]||0)+[-.56,0,.38,.16,-.94,.31][slot]+
    (q.order?.length===4?.21:q.pick?.16:q.answer!==undefined?.12:0);
 return {key,slot,itemId:key+':'+slot,skill:n.p.title,b:+b.toFixed(2),c:chance(q)};
}
