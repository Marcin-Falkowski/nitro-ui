# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `d7f624b3dc47d61a76bcc1e852d8751958f38a84`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47788431128), run:

```sh
git worktree add --detach ../test-head d7f624b3dc47d61a76bcc1e852d8751958f38a84
python3 experiment.py experiment.json ../test-head d7f624b3dc47d61a76bcc1e852d8751958f38a84 61b1c094408b2cd77f70867f33928ed2f10923fbc2bbddec28b59c4c71b3a2ca head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 61b1c094408b2cd77f70867f33928ed2f10923fbc2bbddec28b59c4c71b3a2ca base.json
```
