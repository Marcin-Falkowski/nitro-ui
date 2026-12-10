# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `88c6caab8d06805e82e1f45e962cf620c57c7112`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48644833942), run:

```sh
git worktree add --detach ../test-head 88c6caab8d06805e82e1f45e962cf620c57c7112
python3 experiment.py experiment.json ../test-head 88c6caab8d06805e82e1f45e962cf620c57c7112 031c61315c631a26f9de9fb0934b29d23464122f193d48951fdc638a1ea45bb3 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 031c61315c631a26f9de9fb0934b29d23464122f193d48951fdc638a1ea45bb3 base.json
```
