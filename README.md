# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f41fce6537f7d87ce6b91c3bb5ddfee47421b66b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47411688676), run:

```sh
git worktree add --detach ../test-head f41fce6537f7d87ce6b91c3bb5ddfee47421b66b
python3 experiment.py experiment.json ../test-head f41fce6537f7d87ce6b91c3bb5ddfee47421b66b 461ee971ab57c5b3aa32131a2f01b497bab3224c1b62b9a426d4e06a748fd241 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 461ee971ab57c5b3aa32131a2f01b497bab3224c1b62b9a426d4e06a748fd241 base.json
```
