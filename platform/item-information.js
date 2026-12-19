// Fisher information for p(θ)=c+(1−c)·logistic(θ−b), with unit slope.
// Two items with identical success probabilities can provide different
// evidence when guessing floors differ. Use the caller's own p and c.
export function fisherInformation(p,c=0){
 if(!Number.isFinite(p)||!Number.isFinite(c)||p<=c||p>=1||c<0)return 0;
 const slope=(p-c)*(1-p)/(1-c);
 return slope*slope/(p*(1-p));
}

// Approximate fractional posterior variance reduction. Adding expected
// item information I to the current precision 1/V gives
// (V - 1/(1/V+I)) / V = VI/(1+VI).
export function varianceReduction(p,c,standardError){
 if(!Number.isFinite(standardError)||standardError<=0)return 0;
 const information=fisherInformation(p,c);
 if(!information)return 0;
 const ratio=information*standardError**2;
 return ratio===Infinity?1:ratio/(1+ratio);
}
