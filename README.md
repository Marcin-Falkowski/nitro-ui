# Reproduce the review experiment

The reviewer ran the same files and commands against base `485e8ea4b4b3ceaad3bf61c916afe664709b5389` and head `b9734d423d64e5f9ee5493ed90dea1acc4113b8d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47377068180), run:

```sh
git worktree add --detach ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d
python3 experiment.py experiment.json ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d 487b8ab523ba20c583f313b29fe279866ff63ba0fd53929bab95fb8924d9663c head.json
git worktree add --detach ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389
python3 experiment.py experiment.json ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389 487b8ab523ba20c583f313b29fe279866ff63ba0fd53929bab95fb8924d9663c base.json
```
