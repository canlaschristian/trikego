Close the current entry.
1. If anything is red or NOT MET, stop and say so. Exceptions: points left for the second half of an
   L entry, and points that only a run on GitHub or the owner's note in the pull request can prove.
   List these and leave their boxes open. Tick the second kind in the same pull request once the
   proof is there, before the merge: `main` takes no later push.
2. Show `git status --short -uall` and `git diff --stat main`.
3. Update status and boxes in docs/milestones.md, and "Current entry" in CLAUDE.md.
4. Draft the commit message and the pull request text: what changed, each acceptance point with its
   proof, what I must try by hand.
5. Do not commit, push or merge before I say so.
