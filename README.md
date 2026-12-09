# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `8d83caec3c24aad681401bdb0d12a0b757640749`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48335428018), run:

```sh
git worktree add --detach ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749
python3 experiment.py experiment.json ../test-head 8d83caec3c24aad681401bdb0d12a0b757640749 2491834a784184a873916c0223a10edf28d511321026d07be1c7f2402c8a8838 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 2491834a784184a873916c0223a10edf28d511321026d07be1c7f2402c8a8838 base.json
```
