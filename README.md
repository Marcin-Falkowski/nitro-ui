# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `a68156e2495593ee020e6ba6eed0e036751240e5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781171330), run:

```sh
git worktree add --detach ../test-head a68156e2495593ee020e6ba6eed0e036751240e5
python3 experiment.py experiment.json ../test-head a68156e2495593ee020e6ba6eed0e036751240e5 de6f2600b467e2409f0f6f00f18f05cebf114414a2f2f8e3bf294a2141a59454 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 de6f2600b467e2409f0f6f00f18f05cebf114414a2f2f8e3bf294a2141a59454 base.json
```
