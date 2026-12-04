# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `90767e6bc0cf61dd4621c4dcf582bf0912af968e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47431900947), run:

```sh
git worktree add --detach ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e
python3 experiment.py experiment.json ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e d82474a0af33bf0f474b9df49c2de2d34f2ac1f2ee0aac619d843b075a532fa2 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 d82474a0af33bf0f474b9df49c2de2d34f2ac1f2ee0aac619d843b075a532fa2 base.json
```
