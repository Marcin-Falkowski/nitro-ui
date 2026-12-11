# Reproduce the review experiment

The reviewer ran the same files and commands against base `ec0a9ef0e76edfb606914c676c0e1e1e40101a1b` and head `82981ea36abcffec935f3a3f6dbd0c807ec09299`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48743957068), run:

```sh
git worktree add --detach ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299
python3 experiment.py experiment.json ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299 8a6b29db3ad850cdb62fbd7263f1fd2a95be3ed616534e0e5ac4f1d090ab6617 head.json
git worktree add --detach ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b
python3 experiment.py experiment.json ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b 8a6b29db3ad850cdb62fbd7263f1fd2a95be3ed616534e0e5ac4f1d090ab6617 base.json
```
