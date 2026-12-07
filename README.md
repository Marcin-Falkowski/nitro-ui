# Reproduce the review experiment

The reviewer ran the same files and commands against base `8d83caec3c24aad681401bdb0d12a0b757640749` and head `4c8925f5cf5795b9d83a0c47545f9110b0d0b3d0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781200852), run:

```sh
git worktree add --detach ../test-head 4c8925f5cf5795b9d83a0c47545f9110b0d0b3d0
python3 experiment.py experiment.json ../test-head 4c8925f5cf5795b9d83a0c47545f9110b0d0b3d0 1c74e4ff5efab0d75d16601067f66d2fe152194e59d616af93c152d659c41fb4 head.json
git worktree add --detach ../test-base 8d83caec3c24aad681401bdb0d12a0b757640749
python3 experiment.py experiment.json ../test-base 8d83caec3c24aad681401bdb0d12a0b757640749 1c74e4ff5efab0d75d16601067f66d2fe152194e59d616af93c152d659c41fb4 base.json
```
