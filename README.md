# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5448dc2e1ec8939806eeded535e70fd5b76946b7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48593588189), run:

```sh
git worktree add --detach ../test-head 5448dc2e1ec8939806eeded535e70fd5b76946b7
python3 experiment.py experiment.json ../test-head 5448dc2e1ec8939806eeded535e70fd5b76946b7 d634d7035ec394c3f37291040635688dad85998b54bd9fc1038b86c632f2617f head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb d634d7035ec394c3f37291040635688dad85998b54bd9fc1038b86c632f2617f base.json
```
