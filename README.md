# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `90767e6bc0cf61dd4621c4dcf582bf0912af968e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47434558352), run:

```sh
git worktree add --detach ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e
python3 experiment.py experiment.json ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e c2513c690dc2442db25b92fbdd813a1ae465bed1b23ae7af56e01cd15c267dc7 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 c2513c690dc2442db25b92fbdd813a1ae465bed1b23ae7af56e01cd15c267dc7 base.json
```
