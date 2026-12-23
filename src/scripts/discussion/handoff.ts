import {githubLink, kinds, type Kind, type Source} from './display';
import {unfinishedMarkup} from '../../../connector/src/discussion/offer-markup';

interface Draft {
  kind:Kind; title:string; body:string; parent?:string; locator?:string;
  placement?:'both'|'origins'; links:string[]; sources:Source[];
}

// Generate text only. Never put a draft or an identity token in a URL.
// Even a recovered draft cannot opt in on its own.
export function prepareComment(d:Draft, section:string, offer:boolean, ai=false) {
  const kind=d.kind==='correction' && d.placement==='both' ? 'Suggested change' : kinds[d.kind];
  const where=[d.parent || d.locator?.endsWith(' · '+kind)?'':kind,section,d.locator].filter(Boolean).join(' · ');
  const refs=d.links.map((url,i)=>'['+(i+1)+'] '+(d.sources[i]?.label?d.sources[i].label+' — ':'')+url);
  const body=[where,d.body,refs.length?'## Sources\n\n'+refs.join('  \n'):''].filter(Boolean).join('\n\n');
  const text='## '+d.title+'\n\n'+body;
  if (/^\s*\/openislet\b/im.test(text)) throw Error('Remove the sharing line from your writing. Use the checkbox below to add it once.');
  if (offer) {
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(text))
      throw Error('Remove invisible control characters before sharing your comment.');
    if (body.length>20000) throw Error('Shorten your note by '+(body.length-20000)+' characters. The review limit includes your context and sources.');
    if (unfinishedMarkup(text))
      throw Error('Close any HTML comments or code tags before adding a sharing line.');
    let fence='';
    for (const line of text.split('\n')) {
      const ticks=/^ {0,3}(\x60{3,}|~{3,})/.exec(line)?.[1];
      if (ticks && !fence) fence=ticks;
      else if (fence && ticks?.startsWith(fence) && line.trim()===ticks) fence='';
    }
    if (fence) throw Error('Close the code block before adding a sharing line.');
  }
  return offer ? text+'\n\n/openislet share CC-BY-4.0'+(!d.parent && d.placement==='both'?' ORIGINS-001':'')+(ai===true?' AI':'') : text;
}

export function discussionTarget(bridge?:string, reply=false, original?:string) {
  if (!githubLink(bridge)) return;
  if (!reply) return bridge;
  if (githubLink(original,true) && original.split('#')[0]===bridge) return original;
}

