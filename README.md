# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `90767e6bc0cf61dd4621c4dcf582bf0912af968e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47435792164), run:

```sh
git worktree add --detach ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e
python3 experiment.py experiment.json ../test-head 90767e6bc0cf61dd4621c4dcf582bf0912af968e 80f73382e37fad102adba4c59f920dcdab0c88cb7113f783ebc865bb52b85d03 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 80f73382e37fad102adba4c59f920dcdab0c88cb7113f783ebc865bb52b85d03 base.json
```
