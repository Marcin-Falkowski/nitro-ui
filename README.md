# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f6b412226825239415706d8fd80d4b0570031d68`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502242510), run:

```sh
git worktree add --detach ../test-head f6b412226825239415706d8fd80d4b0570031d68
python3 experiment.py experiment.json ../test-head f6b412226825239415706d8fd80d4b0570031d68 34a1b5f56a9c005b78fbb6873aba15714720621adc34ed68f0151da3fe807bcb head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 34a1b5f56a9c005b78fbb6873aba15714720621adc34ed68f0151da3fe807bcb base.json
```
