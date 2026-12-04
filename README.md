# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `90767e6bc0cf61dd4621c4dcf582bf0912af968e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47431374471), run:

```sh
git worktree add --detach ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e
python3 experiment.py experiment.json ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e 9c2bef150e50d83ebaddf0d4a861f46bff03dc51881c2620f69f9b15a021c579 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9c2bef150e50d83ebaddf0d4a861f46bff03dc51881c2620f69f9b15a021c579 base.json
```
