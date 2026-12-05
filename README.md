# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `ea7d6e3b6789663f20606d35b7cb836417423793`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47503095214), run:

```sh
git worktree add --detach ../test-head ea7d6e3b6789663f20606d35b7cb836417423793
python3 experiment.py experiment.json ../test-head ea7d6e3b6789663f20606d35b7cb836417423793 36984433accf98d21fe1cce440eb15eca56187f11b19415af9852daacdc50f50 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 36984433accf98d21fe1cce440eb15eca56187f11b19415af9852daacdc50f50 base.json
```
