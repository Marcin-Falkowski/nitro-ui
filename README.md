# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `8d83caec3c24aad681401bdb0d12a0b757640749`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47784151880), run:

```sh
git worktree add --detach ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749
python3 experiment.py experiment.json ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749 03109781697a68950b4bac08b1945341ab925f803be5e41713b01720e570235b head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 03109781697a68950b4bac08b1945341ab925f803be5e41713b01720e570235b base.json
```
