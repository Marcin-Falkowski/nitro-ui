# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `ea7d6e3b6789663f20606d35b7cb836417423793`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502298698), run:

```sh
git worktree add --detach ../test-head ea7d6e3b6789663f20606d35b7cb836417423793
python3 experiment.py experiment.json ../test-head ea7d6e3b6789663f20606d35b7cb836417423793 e6e7ba25b751519d522a1b27a9f1b440d78d1fb19381f70fa8a8f7d5a24c1bb0 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 e6e7ba25b751519d522a1b27a9f1b440d78d1fb19381f70fa8a8f7d5a24c1bb0 base.json
```
