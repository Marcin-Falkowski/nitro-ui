# Reproduce the review experiment

The reviewer ran the same files and commands against base `3c72fad6d08da04917f46960ae7e63d41c2f907a` and head `b23b4955c7eb17f2dc63788370f32ac025ffa234`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47315494231), run:

```sh
git worktree add --detach ../test-head b23b4955c7eb17f2dc63788370f32ac025ffa234
python3 experiment.py experiment.json ../test-head b23b4955c7eb17f2dc63788370f32ac025ffa234 89946bb216a2d8d384de75801ef43407462409d42e7f929f68f52b7a5c3e1014 head.json
git worktree add --detach ../test-base 3c72fad6d08da04917f46960ae7e63d41c2f907a
python3 experiment.py experiment.json ../test-base 3c72fad6d08da04917f46960ae7e63d41c2f907a 89946bb216a2d8d384de75801ef43407462409d42e7f929f68f52b7a5c3e1014 base.json
```
