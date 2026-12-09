# Reproduce the review experiment

The reviewer ran the same files and commands against base `a0093254085026516efb1f39e55fd69e5967b3d2` and head `dd4a8427769a9cd947f88b59f80d0486b6bc8c17`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48413606882), run:

```sh
git worktree add --detach ../test-head dd4a8427769a9cd947f88b59f80d0486b6bc8c17
python3 experiment.py experiment.json ../test-head dd4a8427769a9cd947f88b59f80d0486b6bc8c17 395d0e5f5ee5e72786de21e49c466c74dcd972935f4a89a81b01525c3a62de85 head.json
git worktree add --detach ../test-base a0093254085026516efb1f39e55fd69e5967b3d2
python3 experiment.py experiment.json ../test-base a0093254085026516efb1f39e55fd69e5967b3d2 395d0e5f5ee5e72786de21e49c466c74dcd972935f4a89a81b01525c3a62de85 base.json
```
