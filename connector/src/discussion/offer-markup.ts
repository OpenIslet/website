// Shared by the browser and importer. Check only the text before a possible
// sharing line. A tag prefix in prose such as <pre-print> is not an opening tag.
export function unfinishedMarkup(text:string):boolean {
  const markers=/<!--|<(pre|code|textarea|script|style)(?=[\s/>]|$)|<\/(pre|code|textarea|script|style)\s*>/gi;
  const stack:string[]=[];
  let marker:RegExpExecArray|null;
  while ((marker=markers.exec(text))) {
    if (marker[0]==='<!--') {
      const end=text.indexOf('-->',markers.lastIndex);
      if (end<0) return true;
      markers.lastIndex=end+3;
    } else if (marker[1]) {
      stack.push(marker[1].toLowerCase());
      // Only an unquoted > ends the opener. A closing tag inside an
      // attribute cannot make a sharing line visible.
      let i=markers.lastIndex;
      while (i<text.length && text[i]!=='>') {
        if (text[i]==='<') return true;
        if (text[i]==='"' || text[i]==="'") {
          i=text.indexOf(text[i],i+1);
          if (i<0) return true;
        }
        i++;
      }
      if (i===text.length) return true;
      markers.lastIndex=i+1;
    } else if (stack.length && stack.pop()!==marker[2].toLowerCase()) {
      return true;
    }
  }
  return stack.length>0;
}
