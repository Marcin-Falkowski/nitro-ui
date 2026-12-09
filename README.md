# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d462c76e77fdb9225004b9da276f9e939e2ec42` and head `7c1745c04e3bba651cd8bac72509639ddd45c86a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48293785450), run:

```sh
git worktree add --detach ../test-head 7c1745c04e3bba651cd8bac72509639ddd45c86a
python3 experiment.py experiment.json ../test-head 7c1745c04e3bba651cd8bac72509639ddd45c86a 022175b936102c5dd9b704f439822ebb69bbc9fb5dca5b2dd1d96121a37bb1ad head.json
git worktree add --detach ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42
python3 experiment.py experiment.json ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42 022175b936102c5dd9b704f439822ebb69bbc9fb5dca5b2dd1d96121a37bb1ad base.json
```
