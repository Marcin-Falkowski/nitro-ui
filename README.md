# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `0e6149edf6846e0eb114ad3f3f44b22f78733659`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47499746492), run:

```sh
git worktree add --detach ../test-head 0e6149edf6846e0eb114ad3f3f44b22f78733659
python3 experiment.py experiment.json ../test-head 0e6149edf6846e0eb114ad3f3f44b22f78733659 cc86e06303bfabf682aea5ed5bd543b9be9fb87fa738b831144b4d495700eb4f head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 cc86e06303bfabf682aea5ed5bd543b9be9fb87fa738b831144b4d495700eb4f base.json
```
