# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `d82075191768049c9a68f5825d3a8ca6e635b40a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47497767284), run:

```sh
git worktree add --detach ../test-head d82075191768049c9a68f5825d3a8ca6e635b40a
python3 experiment.py experiment.json ../test-head d82075191768049c9a68f5825d3a8ca6e635b40a f1f9e43cd0b566b809838215d7ffc2450a38b83fa9ad360368b939c9b55b193c head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 f1f9e43cd0b566b809838215d7ffc2450a38b83fa9ad360368b939c9b55b193c base.json
```
