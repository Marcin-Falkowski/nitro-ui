# Reproduce the review experiment

The reviewer ran the same files and commands against base `485e8ea4b4b3ceaad3bf61c916afe664709b5389` and head `b9734d423d64e5f9ee5493ed90dea1acc4113b8d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47378933886), run:

```sh
git worktree add --detach ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d
python3 experiment.py experiment.json ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d c0cf3231674a0d419e3171657a3af719a4805a41a1289dd290d693b8b1fbe9d6 head.json
git worktree add --detach ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389
python3 experiment.py experiment.json ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389 c0cf3231674a0d419e3171657a3af719a4805a41a1289dd290d693b8b1fbe9d6 base.json
```
