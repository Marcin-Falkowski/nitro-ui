# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `a9a35b6e9c3f434b47e0cde4b7649021956d6e51`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47503926105), run:

```sh
git worktree add --detach ../test-head a9a35b6e9c3f434b47e0cde4b7649021956d6e51
python3 experiment.py experiment.json ../test-head a9a35b6e9c3f434b47e0cde4b7649021956d6e51 2965ccefc3655d7696097f463675026ebb3f8b79b6ad0a18b1e53c4e3e5ba951 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 2965ccefc3655d7696097f463675026ebb3f8b79b6ad0a18b1e53c4e3e5ba951 base.json
```
