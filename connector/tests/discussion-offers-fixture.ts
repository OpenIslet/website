// Simulate reader-authored originals using the production import path.
// Deliberately implement no posting, editing or removal capability.
import { syncPaper } from '../src/discussion/github-sync';
import { discussionURL } from '../src/discussion/github-store';
import { moderatorIds } from '../src/discussion/http';
import type { RemoteComment, Target } from '../src/discussion/github-types';
import type { makeDiscussionFixture } from './discussion-fixture';

const target: Target = {
  paper:'OI-RES-003',owner:'example',repo:'demo',repositoryId:11,number:7,
  discussionId:'D_test',botLogin:'example-app[bot]',
};

export function simulatedOffers(app:ReturnType<typeof makeDiscussionFixture>) {
  const originals:RemoteComment[]=[];
  const remote={snapshot:async()=>originals.map(c=>({...c}))};
  Object.assign(app.env,{
    DISCUSSION_GITHUB_OPEN:'true',DISCUSSION_GITHUB_TARGETS:JSON.stringify([target]),
    DISCUSSION_GITHUB_APP_ID:'21',DISCUSSION_GITHUB_INSTALLATION_ID:'31',
    DISCUSSION_GITHUB_PRIVATE_KEY:'in-process-fixture-only',
  });
  app.transport.remote=remote;
  const poll=()=>syncPaper(app.storage,target,remote,moderatorIds(app.env),app.now);
  async function offer(id:number,login:string,title='A title',parent:string|null=null) {
    const n=originals.length+1, remoteId='DC_'+n;
    originals.push({
      id:remoteId,url:discussionURL(target)+'#discussioncomment-'+n,authorId:id,login,bot:false,
      body:'## '+title+'\n\nExample text.\n/openislet share CC-BY-4.0',hidden:false,parent,
    });
    await poll();
    const row=app.sql.exec<{id:string;revision:string;status:string}>(
      'SELECT n.id,g.revision,n.status FROM discussion_github g JOIN discussion_notes n ON g.note=n.id '+
      'WHERE g.remote=? AND g.native=1 AND g.note=g.canonical',remoteId,
    ).toArray()[0];
    if (!row || row.status!=='pending') throw new Error('Expected a pending offer');
    return {...row,remoteId};
  }
  return {offer,poll,originals};
}
