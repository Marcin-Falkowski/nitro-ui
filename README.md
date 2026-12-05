# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `5b9900dbd1a8aad39fbde698216434edc2fe07b2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506375045), run:

```sh
git worktree add --detach ../test-head 5b9900dbd1a8aad39fbde698216434edc2fe07b2
python3 experiment.py experiment.json ../test-head 5b9900dbd1a8aad39fbde698216434edc2fe07b2 4c602cfb7379e5a9d1fbda5919eb0d89e058fb51001f17cd65104de51df84f1f head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 4c602cfb7379e5a9d1fbda5919eb0d89e058fb51001f17cd65104de51df84f1f base.json
```
