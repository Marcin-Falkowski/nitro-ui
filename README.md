# Reproduce the review experiment

The reviewer ran the same files and commands against base `68ad8080844ac09fa0ae0036853e1cb45d7dad78` and head `dab06c06eb5084637e0444c2524e9c82c41b8cf9`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48460239382), run:

```sh
git worktree add --detach ../test-head dab06c06eb5084637e0444c2524e9c82c41b8cf9
python3 experiment.py experiment.json ../test-head dab06c06eb5084637e0444c2524e9c82c41b8cf9 9de58f0a4299f26edf1686700a14ed171837621a2f4ffc50a281d424c6586d8a head.json
git worktree add --detach ../test-base 68ad8080844ac09fa0ae0036853e1cb45d7dad78
python3 experiment.py experiment.json ../test-base 68ad8080844ac09fa0ae0036853e1cb45d7dad78 9de58f0a4299f26edf1686700a14ed171837621a2f4ffc50a281d424c6586d8a base.json
```
