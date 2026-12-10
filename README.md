# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `870c2a04cafd77454407097b03c36437a8abcfc8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48303075421), run:

```sh
git worktree add --detach ../test-head 870c2a04cafd77454407097b03c36437a8abcfc8
python3 experiment.py experiment.json ../test-head 870c2a04cafd77454407097b03c36437a8abcfc8 ca84ccf50468e427236333e5306947c91bd2b857a9695527e823b95c4cee18cd head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc ca84ccf50468e427236333e5306947c91bd2b857a9695527e823b95c4cee18cd base.json
```
