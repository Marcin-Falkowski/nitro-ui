# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `090a5f9f22c8ea69ea2ea356eb6e290b18c6c460`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48306407168), run:

```sh
git worktree add --detach ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460
python3 experiment.py experiment.json ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460 71921f7c5de979623afa7eaf86e1f59b93bf5e6c315a3991b1c7c9024d660a54 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 71921f7c5de979623afa7eaf86e1f59b93bf5e6c315a3991b1c7c9024d660a54 base.json
```
