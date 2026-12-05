# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `1d7133828b56ac23eae0529f227044916228541b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506840125), run:

```sh
git worktree add --detach ../test-head 1d7133828b56ac23eae0529f227044916228541b
python3 experiment.py experiment.json ../test-head 1d7133828b56ac23eae0529f227044916228541b 2997ef3680bfb0f8b0d589035e777c1450f1be8e5fd91d756596280ee9a911f7 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 2997ef3680bfb0f8b0d589035e777c1450f1be8e5fd91d756596280ee9a911f7 base.json
```
