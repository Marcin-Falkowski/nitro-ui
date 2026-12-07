# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47784719164), run:

```sh
git worktree add --detach ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0
python3 experiment.py experiment.json ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0 012c77c6856e5259aa83ce027db30edb7975285090e0178b3c007ab702a6e9b1 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 012c77c6856e5259aa83ce027db30edb7975285090e0178b3c007ab702a6e9b1 base.json
```
