import type {DiscussionEnv} from './http';
import {readQueueSettings} from '../core/queue/settings';
import {hmacHex} from '../core/queue/crypto';

export function creditReader(env:DiscussionEnv,request:Request){
  const space=env.DISCUSSION;
  if(!space || env.DISCUSSION_OPEN!=='true'||env.DISCUSSION_CREDITS!=='true'||
      env.DISCUSSION_CREDIT_PUBLIC!=='true'||env.DISCUSSION_CREDIT_MCP!=='true')return;
  const secret=readQueueSettings(env).signingKey;
  if(!secret)return;
  return async (query:Record<string,unknown>)=>{
    const caller=await hmacHex(secret,'discussion:ip:'+(request.headers.get('cf-connecting-ip')??'unknown'));
    const result=await space.get(space.idFromName('research')).fetch('https://discussion/',{
      method:'POST',body:JSON.stringify({route:'credit-lookup',body:query,caller,session:''})});
    if(!result.ok)throw Error('Unavailable');
    const data=await result.json() as {items:unknown[],next:number|null};
    if(!Array.isArray(data.items))throw Error('Unavailable');
    return {items:data.items,next:data.next};
  };
}
