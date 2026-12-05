# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `2a78f4bcde836f8e44c1c144fa56b5d38bef97c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460536091), run:

```sh
git worktree add --detach ../test-head 2a78f4bcde836f8e44c1c144fa56b5d38bef97c3
python3 experiment.py experiment.json ../test-head 2a78f4bcde836f8e44c1c144fa56b5d38bef97c3 703b1e55a0f80cf4770339ee41e2d927374aa7e78bb4fe9b130ccde5dcb4338a head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 703b1e55a0f80cf4770339ee41e2d927374aa7e78bb4fe9b130ccde5dcb4338a base.json
```
