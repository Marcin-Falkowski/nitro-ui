# Reproduce the review experiment

The reviewer ran the same files and commands against base `f82e88528c0836cf45724ba11b73095b4210978d` and head `3d0cc05c9442db744aa1da67df081362e20234db`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47516219928), run:

```sh
git worktree add --detach ../test-head 3d0cc05c9442db744aa1da67df081362e20234db
python3 experiment.py experiment.json ../test-head 3d0cc05c9442db744aa1da67df081362e20234db 8b3325c441c630eb05f6fad27751f7229a2702c22ea53542bc0553038cbfb37f head.json
git worktree add --detach ../test-base f82e88528c0836cf45724ba11b73095b4210978d
python3 experiment.py experiment.json ../test-base f82e88528c0836cf45724ba11b73095b4210978d 8b3325c441c630eb05f6fad27751f7229a2702c22ea53542bc0553038cbfb37f base.json
```
