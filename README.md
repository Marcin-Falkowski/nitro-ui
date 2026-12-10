# Reproduce the review experiment

The reviewer ran the same files and commands against base `a4d61b3bef2e3494d9e3a7aa5cb3b0f8d2509363` and head `48291dac9c37103e3d930f9b5511e5a8f1acffc4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48592860889), run:

```sh
git worktree add --detach ../test-head 48291dac9c37103e3d930f9b5511e5a8f1acffc4
python3 experiment.py experiment.json ../test-head 48291dac9c37103e3d930f9b5511e5a8f1acffc4 d5798b2269336dc72f616adb651047371e751fd0b76e083647f3ee5d9f2d5c65 head.json
git worktree add --detach ../test-base a4d61b3bef2e3494d9e3a7aa5cb3b0f8d2509363
python3 experiment.py experiment.json ../test-base a4d61b3bef2e3494d9e3a7aa5cb3b0f8d2509363 d5798b2269336dc72f616adb651047371e751fd0b76e083647f3ee5d9f2d5c65 base.json
```
