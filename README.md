# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `729a1392a89a0458814f90467df82dcbaa531b39`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48476462661), run:

```sh
git worktree add --detach ../test-head 729a1392a89a0458814f90467df82dcbaa531b39
python3 experiment.py experiment.json ../test-head 729a1392a89a0458814f90467df82dcbaa531b39 68744d076eae808d81564b6315dfc4af5f50512ecba5d8fa745cec7483d57e8b head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 68744d076eae808d81564b6315dfc4af5f50512ecba5d8fa745cec7483d57e8b base.json
```
