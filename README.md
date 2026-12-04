# Reproduce the review experiment

The reviewer ran the same files and commands against base `485e8ea4b4b3ceaad3bf61c916afe664709b5389` and head `b9734d423d64e5f9ee5493ed90dea1acc4113b8d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47376492931), run:

```sh
git worktree add --detach ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d
python3 experiment.py experiment.json ../test-head b9734d423d64e5f9ee5493ed90dea1acc4113b8d d5fdb3add3bc7068533a9f40d1777856c496751e36c2a96af1d72eafcec407d2 head.json
git worktree add --detach ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389
python3 experiment.py experiment.json ../test-base 485e8ea4b4b3ceaad3bf61c916afe664709b5389 d5fdb3add3bc7068533a9f40d1777856c496751e36c2a96af1d72eafcec407d2 base.json
```
