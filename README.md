# Reproduce the review experiment

The reviewer ran the same files and commands against base `0dffd83cab229d7e0613295a7b83bfa8a55cf63e` and head `c23e214cb5f2839256615492372e81221b10ef79`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506454953), run:

```sh
git worktree add --detach ../test-head c23e214cb5f2839256615492372e81221b10ef79
python3 experiment.py experiment.json ../test-head c23e214cb5f2839256615492372e81221b10ef79 1ab6a6a54bd67932011b43e87eddd09da44e95131e3b58a221105ae0b3a3a736 head.json
git worktree add --detach ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e
python3 experiment.py experiment.json ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e 1ab6a6a54bd67932011b43e87eddd09da44e95131e3b58a221105ae0b3a3a736 base.json
```
