# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `652b69058161d0789b43b2b1c424e571e992899c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47780237952), run:

```sh
git worktree add --detach ../test-head 652b69058161d0789b43b2b1c424e571e992899c
python3 experiment.py experiment.json ../test-head 652b69058161d0789b43b2b1c424e571e992899c efbc75a562f642749cfa6bc7cba04cae9015b42389caa46b6a27f79d47fca35a head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a efbc75a562f642749cfa6bc7cba04cae9015b42389caa46b6a27f79d47fca35a base.json
```
