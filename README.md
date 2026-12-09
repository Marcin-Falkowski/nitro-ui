# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `090a5f9f22c8ea69ea2ea356eb6e290b18c6c460`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48309071886), run:

```sh
git worktree add --detach ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460
python3 experiment.py experiment.json ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460 7962e653b91925c22dadd984efa125759036fd2068eee6afadf1ab19075e88b3 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 7962e653b91925c22dadd984efa125759036fd2068eee6afadf1ab19075e88b3 base.json
```
