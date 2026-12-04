# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `90767e6bc0cf61dd4621c4dcf582bf0912af968e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47433556142), run:

```sh
git worktree add --detach ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e
python3 experiment.py experiment.json ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e 9fa8ad6cd89012422763d3e391b80fec197efba1e6aa8017e9b4d3a2b64b6339 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9fa8ad6cd89012422763d3e391b80fec197efba1e6aa8017e9b4d3a2b64b6339 base.json
```
