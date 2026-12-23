// Both editors use this client. Keep transport failures distinct from
// explicit refusals and previously confirmed receipts, with no network.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {build} from 'esbuild';
import {join} from 'node:path';

const client=(await build({
  entryPoints:[join(import.meta.dirname,'../src/scripts/discussion/author.ts')],
  platform:'browser',bundle:true,format:'iife',globalName:'client',write:false,
})).outputFiles[0].text;
const target='https://github.com/example/forum/discussions/3';
const url=target+'#discussioncomment-456';
const post={target,expectedLogin:'demo',paper:'example',text:'Hello'};
function simulate(status,body) {
  const calls=[];
  const api=runInNewContext(client+'\nclient',{
    URL,AbortController,crypto:globalThis.crypto,window:{setTimeout,clearTimeout},
    fetch:async (route,opts)=>{
      calls.push({route,opts});
      return {ok:status===200,status,json:async()=>{
        if (!body) throw Error('No return payload');
        return body;
      }};
    }
  });
  return {api,calls,send:()=>api.postAsAuthor('https://example.org',post)};
}
for(const [status,error] of [[401,'sign_in_required'],[401,'author_reconnect'],[409,'account_changed'],[409,'orcid_changed']]){
  test('a definite '+error+' requires reconnect and never retries',async()=>{
    const {send,calls}=simulate(status,{error,message:'Reconnect to post.'});
    await assert.rejects(send(),e=>e.reconnect && !e.ambiguous && e.code===error);
    assert.equal(calls.length,1);
  });
}
for(const [status,error] of [[503,'posting_disabled'],[503,'discussion_closed'],[422,'post_refused'],[429,'rate_limited']]){
  test('a definite '+error+' leaves manual posting available',async()=>{
    const {send,calls}=simulate(status,{error,message:'Explanation from service.'});
    await assert.rejects(send(),e=>!e.ambiguous && !e.earlierUrl && e.code===error && e.message==='Explanation from service.');
    assert.equal(calls.length,1);
  });
}
for(const [status,body] of [[502,{error:'post_unknown'}],[409,{error:'post_pending'}],[500,{}],[200,null],
  [200,{url,alreadyPosted:'yes'}],[200,{url:'https://example.org/fake',alreadyPosted:true}],
  [200,{url:target.replace('/3','/4')+'#discussioncomment-456',alreadyPosted:true}]]){
  test('hold on uncertain result '+status+' '+JSON.stringify(body),async()=>{
    const {send,calls}=simulate(status,body);
    await assert.rejects(send(),e=>e.ambiguous && !e.earlierUrl && /GitHub/.test(e.message));
    assert.equal(calls.length,1);
  });
}
test('a prior receipt does not return fresh posting success, even if the URL is valid',async()=>{
  const {send,calls}=simulate(200,{url,alreadyPosted:true});
  await assert.rejects(send(),e=>!e.ambiguous && e.earlierUrl===url && /earlier/i.test(e.message));
  assert.equal(calls.length,1);
  assert.equal(await simulate(200,{url}).send(),url);
});
test('mention notices show plausible handles and teams once, exclude email addresses and limit output',()=>{
  const {api:{mentionNotice}}=simulate();
  assert.equal(mentionNotice('name@example.org, user.name+tag@example.org or @@'), '');
  assert.equal(mentionNotice('Do you see this, @Someone? @someone and (@team-name/checks).'),
    'GitHub may notify @Someone and @team-name/checks.');
  assert.ok(mentionNotice('@example '.repeat(40)).length<80);
  assert.match(mentionNotice(Array.from({length:30},(_,i)=>'@person'+i).join(' ')),/25 more/);
});

for (const [status,body,rejected] of [
  [200,{url},false], [429,{error:'limited'},false], [502,{error:'post_unknown'},false],
  [401,{error:'author_reconnect'},false], [401,{error:'sign_in_required'},true],
  [409,{error:'account_changed'},true], [409,{error:'orcid_changed'},true],
]) {
  test('one grant per author across both editors, including stale session reads after '+(body.error||'success'),async()=>{
    const {api,calls,send}=simulate(status,body);
    const stale={login:'Demo',canPost:true,orcid:'example'};
    const other={login:'another',canPost:true};
    if (status===200) assert.equal(await send(),url);
    else await assert.rejects(send());
    const user=api.availableAuthor(stale);
    if (rejected) assert.equal(user,null);
    else {assert.equal(user.login,stale.login);assert.equal(user.canPost,false);}
    assert.equal(api.availableAuthor(other),other);
    assert.equal(api.availableAuthor(null),null);
    assert.equal(api.availableAuthor(stale)?.canPost===true,false);
    await assert.rejects(api.postAsAuthor('https://example.org',{...post,paper:'OCP-BOARD'}),e=>e.reconnect && !e.ambiguous);
    assert.equal(calls.length,1);
    assert.equal(stale.canPost,true);
    // A new OAuth return loads another document with a fresh server session.
    assert.equal(simulate(200,{url}).api.availableAuthor(stale),stale);
  });
}

test('a simultaneous second attempt stays uncertain until the first request finishes',async()=>{
  const {send,calls}=simulate(200,{url});
  const first=send();
  await assert.rejects(send(),e=>e.ambiguous && !e.reconnect);
  assert.equal(await first,url);
  assert.equal(calls.length,1);
});
