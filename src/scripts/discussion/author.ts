import { request, RequestError } from './account';
import { githubLink, type User } from './display';

export class AuthorPostError extends Error {
  constructor(message:string, public ambiguous=false, public reconnect=false, public earlierUrl?:string, public code?:string) {
    super(message);
  }
}

// Advisory only. The exact text stays visible because rendering and
// notification preferences are controlled by GitHub.
export function mentionNotice(text:string):string {
  const mentions=new Map<string,string>();
  for(const m of text.matchAll(/(?:^|[^\p{L}\p{N}_.+@-])(@[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?(?:\/[a-z\d][a-z\d_-]*)?)(?![a-z\d_-])/giu)) {
    const key=m[1].toLowerCase();
    if (!mentions.has(key)) mentions.set(key,m[1].length>80?m[1].slice(0,79)+'…':m[1]);
  }
  const names=[...mentions.values()].slice(0,5);
  if (!names.length) return '';
  if (mentions.size>5) names.push((mentions.size-5)+' more');
  const last=names.pop();
  return 'GitHub may notify '+(names.length?names.join(', ')+' and ':'')+last+'.';
}

interface Contribution {
  recognition?:import('../credit/choices').Choice;
  paper:string;
  text:string;
  parent?:string;
  expectedLogin:string;
  orcid?:string;
  target:string;
}
const uncertain = 'We couldn’t confirm whether GitHub received this. Check the discussion before posting again.';
// Both editors share one single-use GitHub grant. A delayed session read,
// even from the other editor, cannot restore it. The OAuth return reloads
// the document. This guard has no persistent storage or posting authority.
const attempts=new Map<string,'inflight'|'rejected'|'spent'>();
export function availableAuthor(user:User|null):User|null {
  if (!user?.login) return user;
  const attempt=attempts.get(user.login.toLowerCase());
  if (attempt==='rejected') return null;
  return attempt?{...user,canPost:false}:user;
}

// Called only by the contributor's final publish button. No callback, retry
// loop, MCP handler or local draft retrieval can trigger this operation.
export async function postAsAuthor(api:string, args:Contribution):Promise<string> {
  const {paper,text,parent,expectedLogin,orcid,target}=args;
  if ((!githubLink(target) && !githubLink(target,true)) || !expectedLogin || !text.trim())
    throw new AuthorPostError('Check your GitHub account and the discussion link.');
  const key=expectedLogin.toLowerCase();
  const prior=attempts.get(key);
  if (prior==='inflight') throw new AuthorPostError('A post is already in progress.',true);
  if (prior) throw new AuthorPostError('Allow posting with GitHub again before continuing.',false,true,undefined,
    prior==='rejected'?'sign_in_required':'author_reconnect');
  attempts.set(key,'inflight');
  try {
    const requestId=Array.from(crypto.getRandomValues(new Uint8Array(32)),
      b=>b.toString(16).padStart(2,'0')).join('');
    const result=await request<{url?:string;alreadyPosted?:boolean}>(api,'post',{
      paper,text,parent,expectedLogin,orcid,confirmed:true,requestId,
      ...(args.recognition?{recognition:args.recognition}:{}),
    });
    if (!githubLink(result?.url,true) || result.url.split('#')[0]!==target.split('#')[0])
      throw new AuthorPostError(uncertain,true);
    if (result.alreadyPosted===true)
      throw new AuthorPostError('You posted a matching contribution earlier. No new post was made. Your draft is still here.',false,false,result.url);
    if (result.alreadyPosted!==undefined && result.alreadyPosted!==false)
      throw new AuthorPostError(uncertain,true);
    return result.url;
  } catch (err) {
    if (err instanceof AuthorPostError) throw err;
    // Only explicit pre-write errors can override the 5xx uncertainty rule.
    if (err instanceof RequestError && err.status===503 &&
        (err.code==='posting_disabled' || err.code==='discussion_closed'))
      throw new AuthorPostError(err.message,false,false,undefined,err.code);
    if (!(err instanceof RequestError) || err.status===0 || err.status>=500 ||
        err.code==='post_pending' || err.code==='post_unknown') throw new AuthorPostError(uncertain,true);
    const reconnect=err.status===401 || err.code==='account_changed' || err.code==='orcid_changed';
    if (reconnect && err.code!=='author_reconnect') attempts.set(key,'rejected');
    throw new AuthorPostError(err.message,false,reconnect,undefined,err.code);
  } finally {
    if (attempts.get(key)==='inflight') attempts.set(key,'spent');
  }
}
