// Plain editorial context pinned to two exact run records. Never change the sealed review.
export function reviewNote(digest:string,question:string,key:string,repeat:number) {
  if(question!=='overall'||key!=='neon')return null;
  const flagged = (digest==='97f28ac827764f11911f3954a76a06795a292eab911d34112612534b77281f24' && repeat===5)
    || (digest==='222bedb62d7688b223a1cc10f8664be78f2ead90de35215754ca56ff6a2db555' && repeat===4);
  return flagged ? {
    text:'An early search did examine a virus-exposed beta-cell line at six hours. The deeper 24-hour test discussed in this review was missing.',
    refs:['E5.9a','E5.9b']
  } : null;
}
