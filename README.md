# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `a68156e2495593ee020e6ba6eed0e036751240e5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47786045544), run:

```sh
git worktree add --detach ../test-head a68156e2495593ee020e6ba6eed0e036751240e5
python3 experiment.py experiment.json ../test-head a68156e2495593ee020e6ba6eed0e036751240e5 5d12fd18bfcea49b39621c752f266a782ca0f93fae5db6bcdce541f2245cb331 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 5d12fd18bfcea49b39621c752f266a782ca0f93fae5db6bcdce541f2245cb331 base.json
```
