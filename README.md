# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `80966a3dc597d83134b2db2638f91362cd36f07e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47315316321), run:

```sh
git worktree add --detach ../test-head 80966a3dc597d83134b2db2638f91362cd36f07e
python3 experiment.py experiment.json ../test-head 80966a3dc597d83134b2db2638f91362cd36f07e aa332ce9d97318ecff23407a3b884b96673b89ac8cce747c72addd04eda70927 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 aa332ce9d97318ecff23407a3b884b96673b89ac8cce747c72addd04eda70927 base.json
```
