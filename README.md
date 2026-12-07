# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `9f64213c449b150a024c664572de6e00bcfb3338`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781541392), run:

```sh
git worktree add --detach ../test-head 9f64213c449b150a024c664572de6e00bcfb3338
python3 experiment.py experiment.json ../test-head 9f64213c449b150a024c664572de6e00bcfb3338 95e5601061cd62f83c25fa790021c9492cd1d8d7e3bac8c1072554f6892ef493 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 95e5601061cd62f83c25fa790021c9492cd1d8d7e3bac8c1072554f6892ef493 base.json
```
