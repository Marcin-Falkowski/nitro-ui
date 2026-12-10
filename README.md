# Reproduce the review experiment

The reviewer ran the same files and commands against base `00a80fd0c9ccc8ca55b548ddda97b62ea34be989` and head `c880b1ecf3e9927c7f0013a6014fb11d536c2608`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48456945246), run:

```sh
git worktree add --detach ../test-head c880b1ecf3e9927c7f0013a6014fb11d536c2608
python3 experiment.py experiment.json ../test-head c880b1ecf3e9927c7f0013a6014fb11d536c2608 6cd1d4abe481d9f8d7929c1fd1acf72c5f613ea37eaef47c1c6efd10337f3843 head.json
git worktree add --detach ../test-base 00a80fd0c9ccc8ca55b548ddda97b62ea34be989
python3 experiment.py experiment.json ../test-base 00a80fd0c9ccc8ca55b548ddda97b62ea34be989 6cd1d4abe481d9f8d7929c1fd1acf72c5f613ea37eaef47c1c6efd10337f3843 base.json
```
