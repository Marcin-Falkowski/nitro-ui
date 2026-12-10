# Reproduce the review experiment

The reviewer ran the same files and commands against base `82981ea36abcffec935f3a3f6dbd0c807ec09299` and head `08e8ae3763b4fc09f1e8561543467a9c9defbe82`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48621073812), run:

```sh
git worktree add --detach ../test-head 08e8ae3763b4fc09f1e8561543467a9c9defbe82
python3 experiment.py experiment.json ../test-head 08e8ae3763b4fc09f1e8561543467a9c9defbe82 102faaabd9194adfb0ac687f05f811d4b766d326999ad4669bd9e4cb6e465df9 head.json
git worktree add --detach ../test-base 82981ea36abcffec935f3a3f6dbd0c807ec09299
python3 experiment.py experiment.json ../test-base 82981ea36abcffec935f3a3f6dbd0c807ec09299 102faaabd9194adfb0ac687f05f811d4b766d326999ad4669bd9e4cb6e465df9 base.json
```
