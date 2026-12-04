# Reproduce the review experiment

The reviewer ran the same files and commands against base `3c72fad6d08da04917f46960ae7e63d41c2f907a` and head `b23b4955c7eb17f2dc63788370f32ac025ffa234`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47316911888), run:

```sh
git worktree add --detach ../test-head b23b4955c7eb17f2dc63788370f32ac025ffa234
python3 experiment.py experiment.json ../test-head b23b4955c7eb17f2dc63788370f32ac025ffa234 3caddcefbbd415eba246fdc91fff021fc4ef672c0bf47abf8b3a51292c4ef88d head.json
git worktree add --detach ../test-base 3c72fad6d08da04917f46960ae7e63d41c2f907a
python3 experiment.py experiment.json ../test-base 3c72fad6d08da04917f46960ae7e63d41c2f907a 3caddcefbbd415eba246fdc91fff021fc4ef672c0bf47abf8b3a51292c4ef88d base.json
```
