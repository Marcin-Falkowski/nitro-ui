# Reproduce the review experiment

The reviewer ran the same files and commands against base `a1e2d8048bfc7a02b33885acb1ea2e03689f8d34` and head `759a186e7c1344a99aeb8fed2f4f11d18ebb95cf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47383076008), run:

```sh
git worktree add --detach ../test-head 759a186e7c1344a99aeb8fed2f4f11d18ebb95cf
python3 experiment.py experiment.json ../test-head 759a186e7c1344a99aeb8fed2f4f11d18ebb95cf 8afa7088e3ff53aedd7987cf1a233637e8e9fcd0e7dc977aa4f51650447ec0f7 head.json
git worktree add --detach ../test-base a1e2d8048bfc7a02b33885acb1ea2e03689f8d34
python3 experiment.py experiment.json ../test-base a1e2d8048bfc7a02b33885acb1ea2e03689f8d34 8afa7088e3ff53aedd7987cf1a233637e8e9fcd0e7dc977aa4f51650447ec0f7 base.json
```
