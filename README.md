# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `8d83caec3c24aad681401bdb0d12a0b757640749`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47785062967), run:

```sh
git worktree add --detach ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749
python3 experiment.py experiment.json ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749 b3bd56c5e9840b284b9365a2cbd2af78a228e488c7dcb0c699ab79cda3eb965f head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 b3bd56c5e9840b284b9365a2cbd2af78a228e488c7dcb0c699ab79cda3eb965f base.json
```
