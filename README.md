# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `871a623988e35310b9823de457f3ebf75be6e8eb`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48357763185), run:

```sh
git worktree add --detach ../test-head 871a623988e35310b9823de457f3ebf75be6e8eb
python3 experiment.py experiment.json ../test-head 871a623988e35310b9823de457f3ebf75be6e8eb 59d1b1ffaa3e06c7ace1e4074bb9ac7fcb336a8991daf7b5fd517914c9b6bb1f head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 59d1b1ffaa3e06c7ace1e4074bb9ac7fcb336a8991daf7b5fd517914c9b6bb1f base.json
```
