# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `b6c642fc6f3704cc5509a23e676023763255a727`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48307119957), run:

```sh
git worktree add --detach ../test-head b6c642fc6f3704cc5509a23e676023763255a727
python3 experiment.py experiment.json ../test-head b6c642fc6f3704cc5509a23e676023763255a727 6b48a00ac03d3729519da54f22626fd142cf493919391f3515ff0d33e77265c1 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 6b48a00ac03d3729519da54f22626fd142cf493919391f3515ff0d33e77265c1 base.json
```
