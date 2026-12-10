# Reproduce the review experiment

The reviewer ran the same files and commands against base `a0093254085026516efb1f39e55fd69e5967b3d2` and head `dd4a8427769a9cd947f88b59f80d0486b6bc8c17`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48423536269), run:

```sh
git worktree add --detach ../test-head dd4a8427769a9cd947f88b59f80d0486b6bc8c17
python3 experiment.py experiment.json ../test-head dd4a8427769a9cd947f88b59f80d0486b6bc8c17 7457d1f799f3bfad406f039d2a8c0e92061cd8e151aff827ca649e65832a7b4c head.json
git worktree add --detach ../test-base a0093254085026516efb1f39e55fd69e5967b3d2
python3 experiment.py experiment.json ../test-base a0093254085026516efb1f39e55fd69e5967b3d2 7457d1f799f3bfad406f039d2a8c0e92061cd8e151aff827ca649e65832a7b4c base.json
```
