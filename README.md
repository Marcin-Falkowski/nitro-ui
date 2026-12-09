# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `541dff4a0e5b9c9279a0bbf98a49a093560724df`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48330264474), run:

```sh
git worktree add --detach ../test-head 541dff4a0e5b9c9279a0bbf98a49a093560724df
python3 experiment.py experiment.json ../test-head 541dff4a0e5b9c9279a0bbf98a49a093560724df 0c893f40690a6f16a29569e0ff102b5a29ac5271f1f279770b47a1a6b61042eb head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 0c893f40690a6f16a29569e0ff102b5a29ac5271f1f279770b47a1a6b61042eb base.json
```
