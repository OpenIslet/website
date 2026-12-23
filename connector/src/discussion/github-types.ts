// A single explicit, public GitHub discussion per research article.
// Opaque GraphQL node IDs are distinct from numeric repository and user IDs.
export interface Target {
  paper:string;
  owner:string;
  repo:string;
  repositoryId:number;
  discussionId:string;
  number:number;
  botLogin:string;
}
export interface BridgeEnv {
  DISCUSSION_GITHUB_OPEN?:string;
  DISCUSSION_GITHUB_TARGETS?:string;
  DISCUSSION_GITHUB_APP_ID?:string;
  DISCUSSION_GITHUB_INSTALLATION_ID?:string;
  DISCUSSION_GITHUB_PRIVATE_KEY?:string;
}
export interface RemoteComment {
  id:string;
  parent:string|null;
  url:string;
  body:string;
  login:string;
  authorId:number; // positive GitHub user database ID, zero for unavailable or non-user
  bot:boolean;
  hidden:boolean; // deleted, minimized or unavailable
}
// A fixed word an operator can act on. Never provider text, addresses, accounts or content.
export class SyncProblem extends Error {
  constructor(public readonly code:string) { super('GitHub discussion sync could not be confirmed.'); }
}
export interface Remote {
  // Reject on incomplete or ambiguous snapshots. Do not infer deletions on transport failures.
  snapshot(target:Target):Promise<RemoteComment[]>;
  // Direct source read for a moderator's publish action. Test doubles may use a full snapshot.
  one?(target:Target, id:string):Promise<RemoteComment|null>;
}
