// IIP-0087, reconciliation D and E (no Design C, no academic backups).
// Five eligible cell options and six delivery routes are different dimensions.
// Open-G can count in the model while its laboratory hold remains in force.
// The Z entry stands for the provisional null assumption, distinct from intact Open-Z.
export const primaryKeys = ['open-s','open-n','open-mir','open-z','open-g'] as const;
export const primaryWithoutG = primaryKeys.filter(k => k !== 'open-g');

export function primaryRows<T extends {key:string, id:string, held:boolean}>(rows:readonly T[]) {
  const ids = ['D-Open','O-Null','O-miR-Open','Arm-Z-Open','Auto-GINS-Open'];
  return primaryKeys.map((k,i) => {
    const found=rows.filter(row=>row.key===k);
    if(found.length!==1 || found[0].id!==ids[i] || found[0].held!==(k==='open-g')) {
      throw new Error('Check the primary pathway roster and hold status for '+k);
    }
    return found[0];
  });
}
