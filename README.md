# Reproduce the review experiment

The reviewer ran the same files and commands against base `f8f19610bc4e38591635380f27321eea481dda7b` and head `9a9cb349a097b3506da05fc4a02fe5164b88de43`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47792279950), run:

```sh
git worktree add --detach ../test-head 9a9cb349a097b3506da05fc4a02fe5164b88de43
python3 experiment.py experiment.json ../test-head 9a9cb349a097b3506da05fc4a02fe5164b88de43 b55171c488b281d1c475c10fe85c1195357706c71fc93e6b0f1179d20c6ca383 head.json
git worktree add --detach ../test-base f8f19610bc4e38591635380f27321eea481dda7b
python3 experiment.py experiment.json ../test-base f8f19610bc4e38591635380f27321eea481dda7b b55171c488b281d1c475c10fe85c1195357706c71fc93e6b0f1179d20c6ca383 base.json
```
