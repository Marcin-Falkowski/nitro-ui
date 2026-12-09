# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `f1339034a66a7d95717d49e83c2ea757dd53e9d4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296459949), run:

```sh
git worktree add --detach ../test-head f1339034a66a7d95717d49e83c2ea757dd53e9d4
python3 experiment.py experiment.json ../test-head f1339034a66a7d95717d49e83c2ea757dd53e9d4 2566d08f31bf97bfdcb177a9a8a2489bfd54f9bd57339bc1271258bdacbb7780 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 2566d08f31bf97bfdcb177a9a8a2489bfd54f9bd57339bc1271258bdacbb7780 base.json
```
