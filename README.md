# Reproduce the review experiment

The reviewer ran the same files and commands against base `2f890aa73e139d779730f8a923aebf3b6d92e994` and head `bd382ccf2cc98ec58ebbe1d4b158c2f2bfb49ed0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48592141098), run:

```sh
git worktree add --detach ../test-head bd382ccf2cc98ec58ebbe1d4b158c2f2bfb49ed0
python3 experiment.py experiment.json ../test-head bd382ccf2cc98ec58ebbe1d4b158c2f2bfb49ed0 95e3fedde17220847017b3d210f3c1f5d8ab39a5067e4431941bcbd76c3b9b5f head.json
git worktree add --detach ../test-base 2f890aa73e139d779730f8a923aebf3b6d92e994
python3 experiment.py experiment.json ../test-base 2f890aa73e139d779730f8a923aebf3b6d92e994 95e3fedde17220847017b3d210f3c1f5d8ab39a5067e4431941bcbd76c3b9b5f base.json
```
