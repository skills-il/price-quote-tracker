# Submitting an App

What agentskills.co.il/apps/submit checks, and what it refuses. `AGENTS.md` covers how to build the
App; this page covers the repository, the version tag, the listing and what happens after
approval.

## Who can submit

- You sign in to agentskills.co.il with a linked GitHub account and confirm you are 18 or older.
- Your GitHub account must be an admin of the repository. The site checks this and refuses
  anyone else.
- The Skills IL GitHub App must be installed on the repository. If it is not, the form shows
  an install link; choose only this repository, then submit again.
- The repository must be public and keep the MIT license.

## The version tag

A submission names a tag. The site pins the App to the commit that tag points at, and Download and
"Run with your agent" serve exactly that commit.

- Tag names: `v` followed by 1 to 63 letters, digits, `.`, `_` or `-` (for example `v1.0.0`).
- A tag is submitted once. Submitting it again is refused with "This tag was already submitted.
  Push a new tag."
- If the tag moves after the form read it, the form refuses with "The tag now points at a
  different commit. Push a new tag and submit that."
- Never move or delete a tag once it is pushed. A fix is a new commit and a new tag.

## The tag ruleset

The repository needs a tag ruleset. The site accepts it when ALL of these hold for at least one
ruleset:

- `target` is `tag` and `enforcement` is `active`;
- its include list contains `refs/tags/v*`, `refs/tags/*` or `~ALL`;
- it has all three rules `deletion`, `non_fast_forward` and `update` (Restrict updates);
- its bypass list is empty.

All of these are required. Without `update`, a tag can still be moved forward to a later commit.
The site cannot read the bypass list, so it relies on you here: anyone on that list can move the
tag, and a moved tag pauses an approved App. Do not add `creation` (Restrict creations): it blocks
your own next tag.

```bash
gh api --method POST repos/OWNER/REPO/rulesets --input - <<'EOF'
{
  "name": "protect-version-tags",
  "target": "tag",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/tags/v*"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "update", "parameters": { "update_allows_fetch_and_merge": false } }
  ]
}
EOF
```

## The App's name

`name` in `APP.md` becomes the listing address. It cannot change once a version of the App has
been approved. The form refuses a name another App uses ("Another App already uses this name.")
and a reserved name ("This name is reserved."). Never use a protected professional title in the
name, the listing or the images.

## The listing fields

| Field | Rule |
|---|---|
| Name (Hebrew) | Required, 1 to 80 characters |
| Description (Hebrew) | Required, up to 2000 characters |
| Name and description (English) | Optional, same limits. Filled in for you when `APP.md` has `name_en` and `description_en` |
| Category | Required: one of the Skills IL categories the form lists |
| Live demo | Required, `demo.url` from `APP.md`: exactly `https://<label>.vercel.app` with nothing after it but an optional `/`. It must open: we load it when you submit and again before approval |
| Video | Optional: `https://www.youtube.com/watch?v=<id>`, `https://youtu.be/<id>` or `https://www.loom.com/share/<id>` |
| Reviewer notes | Optional, up to 2000 characters |

## The images

| Image | Size it is shown at | Largest upload | How many |
|---|---|---|---|
| Logo | 512x512 | 2 MB | 1 |
| Mobile screenshot | 780x1688 | 5 MB each | at least 1, up to 5 |
| Desktop screenshot | 1440x900 | 5 MB each | up to 5 |

PNG, JPEG or WebP. Every image is re-encoded to WebP at the size above: the logo is cropped from
the centre and screenshots from the top, so upload at that size (or the same proportions) to
avoid losing anything.

Upload exactly one desktop screenshot, of the demo's first screen. The weekly demo check compares
the live demo with a desktop screenshot (with several, it is not defined which one), and a demo
that differs by more than 15% is replaced by the screenshot on the site.

## When an approved App is paused

A paused App keeps its page, reviews and comments, but downloads and the demo stop until it is
checked again. An App is paused when:

- its approved tag moves, or is deleted;
- the tag ruleset is turned off;
- the repository is made private or deleted;
- the Skills IL GitHub App is removed from the repository;
- a rule in `rules.json` ended more than 60 days ago and no newer version was approved;
- you pause it yourself from My Apps (agentskills.co.il/apps/mine), or Skills IL pauses it for
  review.

A pause is never lifted automatically: Skills IL lifts it, or approving a new version does.
