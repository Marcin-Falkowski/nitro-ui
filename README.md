# Reproduce the review experiment

The reviewer ran the same files and commands against base `dab1c87488c7f09a5282c78258b1fccb460a7445` and head `9a16fad047a6c850fed5456402cd3518270ea1d4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48576235610), run:

```sh
git worktree add --detach ../test-head 9a16fad047a6c850fed5456402cd3518270ea1d4
python3 experiment.py experiment.json ../test-head 9a16fad047a6c850fed5456402cd3518270ea1d4 ccf2e22687f0c46eae7cc89730ba8c9f0b262b09a5dbd431ef62753a2ecca41f head.json
git worktree add --detach ../test-base dab1c87488c7f09a5282c78258b1fccb460a7445
python3 experiment.py experiment.json ../test-base dab1c87488c7f09a5282c78258b1fccb460a7445 ccf2e22687f0c46eae7cc89730ba8c9f0b262b09a5dbd431ef62753a2ecca41f base.json
```
