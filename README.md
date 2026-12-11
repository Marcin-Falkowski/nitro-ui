# Reproduce the review experiment

The reviewer ran the same files and commands against base `82981ea36abcffec935f3a3f6dbd0c807ec09299` and head `dec7933e243a3a9696d0d760f0e2fc6745c4650f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48748308786), run:

```sh
git worktree add --detach ../test-head dec7933e243a3a9696d0d760f0e2fc6745c4650f
python3 experiment.py experiment.json ../test-head dec7933e243a3a9696d0d760f0e2fc6745c4650f 239b222d696ac90915d35340cfece98bf09739ad00e09ddb70104626026c1bbe head.json
git worktree add --detach ../test-base 82981ea36abcffec935f3a3f6dbd0c807ec09299
python3 experiment.py experiment.json ../test-base 82981ea36abcffec935f3a3f6dbd0c807ec09299 239b222d696ac90915d35340cfece98bf09739ad00e09ddb70104626026c1bbe base.json
```
