# Reproduce the review experiment

The reviewer ran the same files and commands against base `0dffd83cab229d7e0613295a7b83bfa8a55cf63e` and head `c23e214cb5f2839256615492372e81221b10ef79`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47507096395), run:

```sh
git worktree add --detach ../test-head c23e214cb5f2839256615492372e81221b10ef79
python3 experiment.py experiment.json ../test-head c23e214cb5f2839256615492372e81221b10ef79 909ff5b4c6fb58ecf3be9c5a3c37a4b365314492ba6d2423d8bdf8d75e999a67 head.json
git worktree add --detach ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e
python3 experiment.py experiment.json ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e 909ff5b4c6fb58ecf3be9c5a3c37a4b365314492ba6d2423d8bdf8d75e999a67 base.json
```
