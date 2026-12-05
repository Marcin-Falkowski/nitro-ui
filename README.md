# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `2a78f4bcde836f8e44c1c144fa56b5d38bef97c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460892784), run:

```sh
git worktree add --detach ../test-head 2a78f4bcde836f8e44c1c144fa56b5d38bef97c3
python3 experiment.py experiment.json ../test-head 2a78f4bcde836f8e44c1c144fa56b5d38bef97c3 804b7661583f2c6a55832a382ed7a3549f2c666c77ad3f49b9eb43bf2aa9d932 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 804b7661583f2c6a55832a382ed7a3549f2c666c77ad3f49b9eb43bf2aa9d932 base.json
```
