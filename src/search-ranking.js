const normalize=value=>String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
export function relevance(title,query){
  const text=normalize(title),term=normalize(query);
  if(!term||!text)return 0;
  if(text===term)return 4;
  if(text.startsWith(term))return 3+term.length/text.length;
  if(text.includes(term))return 2+term.length/text.length;
  const chars=new Set(term);
  return [...chars].filter(c=>text.includes(c)).length/chars.size;
}
