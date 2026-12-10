# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `82981ea36abcffec935f3a3f6dbd0c807ec09299`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48620414659), run:

```sh
git worktree add --detach ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299
python3 experiment.py experiment.json ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299 494752ca27e47ac4bad6e178242a41f08c6ec440142cc1e334598447ee508eff head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 494752ca27e47ac4bad6e178242a41f08c6ec440142cc1e334598447ee508eff base.json
```
