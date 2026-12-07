# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47786017008), run:

```sh
git worktree add --detach ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0
python3 experiment.py experiment.json ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0 ac02e08ee4edd1323573ddedc3ff39fc2a1a43f7f608d75979eedb9cb370bd56 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a ac02e08ee4edd1323573ddedc3ff39fc2a1a43f7f608d75979eedb9cb370bd56 base.json
```
