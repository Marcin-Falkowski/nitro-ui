# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47785332760), run:

```sh
git worktree add --detach ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0
python3 experiment.py experiment.json ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0 d21cd8084bfc1f2fe746854c748d6f021bd224add63e1fc3dd8a3329909f21d4 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a d21cd8084bfc1f2fe746854c748d6f021bd224add63e1fc3dd8a3329909f21d4 base.json
```
