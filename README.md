# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `5b9900dbd1a8aad39fbde698216434edc2fe07b2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505598176), run:

```sh
git worktree add --detach ../test-head 5b9900dbd1a8aad39fbde698216434edc2fe07b2
python3 experiment.py experiment.json ../test-head 5b9900dbd1a8aad39fbde698216434edc2fe07b2 f6b5f703eced889276e58981062d11180b83de4b12af9ac3663c878ed5fffe4e head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 f6b5f703eced889276e58981062d11180b83de4b12af9ac3663c878ed5fffe4e base.json
```
