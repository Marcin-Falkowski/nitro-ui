# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `9f64213c449b150a024c664572de6e00bcfb3338`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47780266416), run:

```sh
git worktree add --detach ../test-head 9f64213c449b150a024c664572de6e00bcfb3338
python3 experiment.py experiment.json ../test-head 9f64213c449b150a024c664572de6e00bcfb3338 8b482c6afbd586aa960e6973ec33e113d45916e505333224d7985eaecf264628 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 8b482c6afbd586aa960e6973ec33e113d45916e505333224d7985eaecf264628 base.json
```
