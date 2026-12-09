# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `b6c0675a7389acc3855d1bc28669f2f3e04bd96f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296870094), run:

```sh
git worktree add --detach ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f
python3 experiment.py experiment.json ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f 7daf3f419c7d48e934858329520d518865a1c662f6579521688afb61d7be36ff head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 7daf3f419c7d48e934858329520d518865a1c662f6579521688afb61d7be36ff base.json
```
