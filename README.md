# Reproduce the review experiment

The reviewer ran the same files and commands against base `6cf9d9448686bfeb8291adf5b3c49529cdca823a` and head `b3e2388fb6b690caa03f7f8537796430cc9ac43f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48492044411), run:

```sh
git worktree add --detach ../test-head b3e2388fb6b690caa03f7f8537796430cc9ac43f
python3 experiment.py experiment.json ../test-head b3e2388fb6b690caa03f7f8537796430cc9ac43f 76fccc5c0eb7446ea33f15b7ce5dd43b673a424eecdc1d006591ee61e9b3a7a5 head.json
git worktree add --detach ../test-base 6cf9d9448686bfeb8291adf5b3c49529cdca823a
python3 experiment.py experiment.json ../test-base 6cf9d9448686bfeb8291adf5b3c49529cdca823a 76fccc5c0eb7446ea33f15b7ce5dd43b673a424eecdc1d006591ee61e9b3a7a5 base.json
```
