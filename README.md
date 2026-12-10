# Reproduce the review experiment

The reviewer ran the same files and commands against base `2f890aa73e139d779730f8a923aebf3b6d92e994` and head `6986ad29115ecc3c312b398ea8edb0a674863dcf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48569789340), run:

```sh
git worktree add --detach ../test-head 6986ad29115ecc3c312b398ea8edb0a674863dcf
python3 experiment.py experiment.json ../test-head 6986ad29115ecc3c312b398ea8edb0a674863dcf 2f6743e25c5f452fd07e643cadace4077ff3637584e6ab56b0f0be2115dbb660 head.json
git worktree add --detach ../test-base 2f890aa73e139d779730f8a923aebf3b6d92e994
python3 experiment.py experiment.json ../test-base 2f890aa73e139d779730f8a923aebf3b6d92e994 2f6743e25c5f452fd07e643cadace4077ff3637584e6ab56b0f0be2115dbb660 base.json
```
