# Contributing

OpenIslet takes two kinds of contribution, and they go to different places.

## An idea for the blueprint

A weak spot, a better design choice, or a paper we missed. Please don't open an issue or a pull request here for these. Send an Islet Improvement Proposal (IIP): [openislet.org/start](https://openislet.org/start) walks you through it with your own AI. Software checks it at once, a person reviews each week's IIPs together, and the decision and its reason are posted in public on the issue in [openislet/openislet](https://github.com/openislet/openislet/issues).

## A fix to the website or the connector

For a bug or a small fix, open an issue or go straight to a pull request. For anything bigger, open an issue first so we can agree on it before you spend time.

Build first so the tests can inspect the generated pages. Run the following from the repository root.

```bash
npm ci
export PUBLIC_DISCUSSION_OPEN=false
npm run build:live
CI_REQUIRE_DIST=1 npm test
```

To test the discussion layout, run `npm run build:discussion-staging` and check the generated `connector/src/discussion/papers.json` before testing the connector. This local build writes to `dist-staging`. The connector controls actual access.

For a visible change, check a narrow phone screen and a desktop screen. Try the controls with a keyboard and include screenshots that show what changed.

If you changed the connector, follow [the connector setup guide](connector/README.md) and run its type checks and tests as well.

For changes to the science, send an IIP. The website uses published copies of the release data, references, Idea Graveyard, Check-0 snapshot and blueprint downloads. Editing those copies here would put the site out of step with the blueprint.

## House rules

- Plain English first, the scientist's detail underneath. Short words, short sentences.
- Numbers on the pages come from the data files, not from typing them into a page. The tests check this.
- Everything here is public. Please leave medical and personal details about yourself or anyone else out of issues and pull requests.
- Argue with the idea, not the person. If we remove something we say so in public, with the reason. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licence

Unless you say otherwise, a contribution you send is licensed under the [Apache License 2.0](LICENSE), like the rest of the code (section 5 of the licence).
