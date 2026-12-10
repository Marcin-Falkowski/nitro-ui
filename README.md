# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `42d27e361d15ee59372f6d1d0c22e5eb9875712f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48323413840), run:

```sh
git worktree add --detach ../test-head 42d27e361d15ee59372f6d1d0c22e5eb9875712f
python3 experiment.py experiment.json ../test-head 42d27e361d15ee59372f6d1d0c22e5eb9875712f 16ac5ed4336a0b4f3e081e1bc7f7f59c438d1507b20545f77e3d2f7db6fb4fa1 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 16ac5ed4336a0b4f3e081e1bc7f7f59c438d1507b20545f77e3d2f7db6fb4fa1 base.json
```
