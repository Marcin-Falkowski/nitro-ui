# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `c2f4ed49188161969cb8008c89e50d5ddfce726a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47774454792), run:

```sh
git worktree add --detach ../test-head c2f4ed49188161969cb8008c89e50d5ddfce726a
python3 experiment.py experiment.json ../test-head c2f4ed49188161969cb8008c89e50d5ddfce726a c2028e51d5d3118ac68198557fc167e9cebc395b94304cd11fe8cb52510dcd2a head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 c2028e51d5d3118ac68198557fc167e9cebc395b94304cd11fe8cb52510dcd2a base.json
```
