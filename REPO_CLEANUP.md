# Veereel repo cleanup — untracking committed `node_modules`

**Date:** 17 December 2026 (Phase 1 repo hygiene)
**Status:** `.gitignore` is FIXED (root + `apps/web/`). The tracked files are
STILL in git — `.gitignore` alone never untracks anything. The steps below
remove them from tracking. **Do not run these until Frank approves** — they
change what every clone contains, and step 4 rewrites history, which is
optional and destructive.

## Why

- `apps/web/node_modules/` is committed: **23,530 of the repo's 23,759
  tracked files (99%)** are inside it.
- Working tree: **535 MB total, 451 MB of it `node_modules`**; `.git` pack
  is 78.7 MB compressed. Clones are slow and the tree is misleading.
- Worse, the committed tree is **incomplete/broken**: `react`, `react-dom`,
  `@types/react` and `@prisma/client` are all MISSING from it, so
  `npm run lint` fails (`Cannot find module 'is-glob'`), `tsc --noEmit`
  reports 3,466 errors (mostly "cannot find module"), and `next build`
  dies immediately (`The module 'react' was not found`). A fresh
  `npm install` from `package-lock.json` is required before any local
  verification can pass — the committed tree cannot be trusted as a
  working install.

## Step 1 — Untrack `node_modules` (safe, reversible, no history rewrite)

Run from the repo root. This removes the files from git's index only —
**the files stay on disk**, so the local app keeps working exactly as-is.

```bash
cd ~/workspace/github-projects/veereel   # or wherever the clone lives
git status --short                        # confirm a clean tree first
git rm -r --cached apps/web/node_modules
git status --short                        # expect ~23,530 deletions, all under node_modules/
```

Then commit:

```bash
git add .gitignore apps/web/.gitignore
git commit -m "Untrack apps/web/node_modules; ignore node_modules at every level

node_modules was committed (23,530 files, 451 MB working tree) because the
root .gitignore anchored /node_modules to the repo root only and
apps/web/.gitignore did not exclude it. The committed tree is also
incomplete (react, react-dom, @prisma/client missing), so it was never a
usable install — reinstall from package-lock.json instead."
git push origin main
```

## Step 2 — Verify

```bash
git ls-files | grep -c node_modules        # expect 0
git ls-files | wc -l                       # expect ~229 (was 23,759)
du -sh .                                   # working tree still ~535 MB (files remain on disk)
git count-objects -vH                      # pack size UNCHANGED — see step 4
```

Fresh-clone check (proves the repo is now lean):

```bash
cd /tmp && git clone <repo-url> veereel-clean
du -sh veereel-clean                       # expect ~2–5 MB, not 535 MB
cd veereel-clean/apps/web && npm install   # fresh install from package-lock.json
npm run lint && npx tsc --noEmit && npm run build
```

Note: `npm run build` also needs a database for pages that query Prisma at
build time and network access for Prisma engine binaries / Google Fonts —
it is expected to need `DATABASE_URL` (see `apps/web/.env.example`) and
network. The `next build` verification is still open (see "Verification
status" in the Phase 1 report).

## Step 3 — After the push: every other clone must re-sync

Anyone with an existing clone (including this machine) must run, after
pulling:

```bash
git pull origin main
# node_modules/ is now untracked but still on disk — keep it, or reinstall:
npm install --prefix apps/web   # only if the local tree is broken (it is, here)
```

No force-pull is needed for steps 1–3.

## Step 4 — OPTIONAL: shrink history (DESTRUCTIVE — Frank's explicit approval required)

Steps 1–3 stop the bloat growing, but **every past commit still contains
`node_modules`**, so `.git` stays ~82 MB and old clones stay large. Removing
it from history rewrites every commit hash after the files were added and
**breaks all existing clones** (everyone must re-clone). Do NOT do this
without Frank's explicit go-ahead, and never force-push to `main` casually.

If approved, the safe tool is `git filter-repo` (install it first; it
refuses to run without a fresh clone as a safety measure):

```bash
cd /tmp && git clone <repo-url> veereel-rewrite
cd veereel-rewrite
git filter-repo --path apps/web/node_modules --invert-paths
git log --oneline -3        # confirm history looks right, new hashes
git remote add origin <repo-url>   # filter-repo strips the remote; re-add it
git push --force-with-lease origin main
```

Then **everyone re-clones from scratch** — old clones cannot be repaired
with a pull after this. Also confirm no CI/deploy relies on the old commit
hashes (Vercel auto-deploy on push to `main` will pick up the new HEAD).

## Risk notes

- **No data loss risk from step 1:** `--cached` only touches the index;
  the working tree is untouched. If anything goes wrong before committing,
  `git reset` restores the index.
- **Do not run `git rm -r apps/web/node_modules` (without `--cached`)** —
  that deletes the files from disk and breaks the local app until reinstall.
- **Do not delete `package-lock.json`** — it is the only trustworthy record
  of the intended install (the committed `node_modules` is not).
- **History rewrite (step 4) invalidates all open PRs/branches** based on
  old commits and any pinned commit hashes in docs or Vercel. Only do it
  if the ~82 MB `.git` bothers Frank enough to justify re-cloning.
- **Vercel is unaffected by steps 1–3:** it runs its own `npm install` on
  deploy and never relied on committed `node_modules`.
