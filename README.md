# Reproduce the review experiment

The reviewer ran the same files and commands against base `e8040592199060da33c231bd2f9fe025ff380ce6` and head `4a000a1d8bf5864dd33c2be217470f82ab9f69b3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48524135149), run:

```sh
git worktree add --detach ../test-head 4a000a1d8bf5864dd33c2be217470f82ab9f69b3
python3 experiment.py experiment.json ../test-head 4a000a1d8bf5864dd33c2be217470f82ab9f69b3 ea61fa554cb34921846e7217dcba3c0515a890a8044ba24936cbbea662b2d7b7 head.json
git worktree add --detach ../test-base e8040592199060da33c231bd2f9fe025ff380ce6
python3 experiment.py experiment.json ../test-base e8040592199060da33c231bd2f9fe025ff380ce6 ea61fa554cb34921846e7217dcba3c0515a890a8044ba24936cbbea662b2d7b7 base.json
```
