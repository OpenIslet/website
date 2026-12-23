export interface Actor {
  id: number;
  login: string;
  orcid?: string;
  moderator: boolean;
  owner?: boolean; // The only moderator, with an explicit numeric owner setting.
  remembered: boolean;
  unreviewable?: boolean; // Nobody else is configured to decide on this person's contributions.
}
export interface Result {
  status: number;
  body: Record<string, unknown>;
}
