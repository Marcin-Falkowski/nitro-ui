# Reproduce the review experiment

The reviewer ran the same files and commands against base `36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e` and head `b50845406229998cdb1cae68991ef9247d8e2375`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48581004316), run:

```sh
git worktree add --detach ../test-head b50845406229998cdb1cae68991ef9247d8e2375
python3 experiment.py experiment.json ../test-head b50845406229998cdb1cae68991ef9247d8e2375 3117e052f0cd4f9030edf87572944a3b37d76b314cc6c5e1bf06a72bf2acfaf4 head.json
git worktree add --detach ../test-base 36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e
python3 experiment.py experiment.json ../test-base 36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e 3117e052f0cd4f9030edf87572944a3b37d76b314cc6c5e1bf06a72bf2acfaf4 base.json
```
