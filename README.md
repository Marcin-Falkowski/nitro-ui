# Reproduce the review experiment

The reviewer ran the same files and commands against base `988527532ef4adcbc5aceaa8c26eb8678fc4ffb3` and head `62964913411f6a3f8e7d93c2ec4322d4fac05b57`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48333465393), run:

```sh
git worktree add --detach ../test-head 62964913411f6a3f8e7d93c2ec4322d4fac05b57
python3 experiment.py experiment.json ../test-head 62964913411f6a3f8e7d93c2ec4322d4fac05b57 bebebec1148ccecd73e7b18c2a8d5fc723bfd4380bb40a20d41e0363e03fca74 head.json
git worktree add --detach ../test-base 988527532ef4adcbc5aceaa8c26eb8678fc4ffb3
python3 experiment.py experiment.json ../test-base 988527532ef4adcbc5aceaa8c26eb8678fc4ffb3 bebebec1148ccecd73e7b18c2a8d5fc723bfd4380bb40a20d41e0363e03fca74 base.json
```
