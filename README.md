# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `652b69058161d0789b43b2b1c424e571e992899c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47782360211), run:

```sh
git worktree add --detach ../test-head 652b69058161d0789b43b2b1c424e571e992899c
python3 experiment.py experiment.json ../test-head 652b69058161d0789b43b2b1c424e571e992899c 2ce8441ffe37477278aa34ba5291bc5d709f13b921bb9ec15b186a635b813bc0 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 2ce8441ffe37477278aa34ba5291bc5d709f13b921bb9ec15b186a635b813bc0 base.json
```
