# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `a68156e2495593ee020e6ba6eed0e036751240e5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47786453285), run:

```sh
git worktree add --detach ../test-head a68156e2495593ee020e6ba6eed0e036751240e5
python3 experiment.py experiment.json ../test-head a68156e2495593ee020e6ba6eed0e036751240e5 1264e0988adb75339b8a32ef9d545945ecbcd586cd19fda16c9220e4649a6fb0 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 1264e0988adb75339b8a32ef9d545945ecbcd586cd19fda16c9220e4649a6fb0 base.json
```
