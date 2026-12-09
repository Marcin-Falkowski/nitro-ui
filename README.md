# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `574c14d8f583266461e53d75f7cd35ce5bec6a32`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48328332640), run:

```sh
git worktree add --detach ../test-head 574c14d8f583266461e53d75f7cd35ce5bec6a32
python3 experiment.py experiment.json ../test-head 574c14d8f583266461e53d75f7cd35ce5bec6a32 e006cf64a128e7808e500d2edca63259c7ba41d142e0753d488672546329ff8c head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc e006cf64a128e7808e500d2edca63259c7ba41d142e0753d488672546329ff8c base.json
```
