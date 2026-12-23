## What changed, and why

(In plain English. For an idea about the blueprint itself, send an IIP at https://openislet.org/start instead of a pull request.)

## Checked

- [ ] `npm run build:live` succeeds with `PUBLIC_DISCUSSION_OPEN` explicitly set to `true` or `false`
- [ ] For discussion changes, I checked both layouts and the generated paper registry
- [ ] `CI_REQUIRE_DIST=1 npm test` passes after the build
- [ ] For visible changes, I checked desktop, phone and keyboard navigation
- [ ] I checked what readers see, copy, and download (no internal task names; every estimate states what it compares, what it assumes, and what remains untested; original IDs and links still work)
- [ ] For connector changes, the type checks and connector tests pass
- [ ] No personal details or secrets in the change
