# Reproduce the review experiment

The reviewer ran the same files and commands against base `ad520cd0a464de35bf4f9dfcbe742f0415110893` and head `6d8ba32ed0b2710acce758e160d5c4b87a838ecf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48356430851), run:

```sh
git worktree add --detach ../test-head 6d8ba32ed0b2710acce758e160d5c4b87a838ecf
python3 experiment.py experiment.json ../test-head 6d8ba32ed0b2710acce758e160d5c4b87a838ecf 9ce7edeb92a9bb31070752ea9caaff4485f8654024945d261969e938e01815dc head.json
git worktree add --detach ../test-base ad520cd0a464de35bf4f9dfcbe742f0415110893
python3 experiment.py experiment.json ../test-base ad520cd0a464de35bf4f9dfcbe742f0415110893 9ce7edeb92a9bb31070752ea9caaff4485f8654024945d261969e938e01815dc base.json
```
