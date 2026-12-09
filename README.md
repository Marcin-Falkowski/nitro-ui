# Reproduce the review experiment

The reviewer ran the same files and commands against base `68ad8080844ac09fa0ae0036853e1cb45d7dad78` and head `8b3ec4095d44dd7915ec2e10e35d930cf4905964`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48414140369), run:

```sh
git worktree add --detach ../test-head 8b3ec4095d44dd7915ec2e10e35d930cf4905964
python3 experiment.py experiment.json ../test-head 8b3ec4095d44dd7915ec2e10e35d930cf4905964 cae361fa146e5fc8f9546e60afb01f40538753282398d6483ad1ba6678345299 head.json
git worktree add --detach ../test-base 68ad8080844ac09fa0ae0036853e1cb45d7dad78
python3 experiment.py experiment.json ../test-base 68ad8080844ac09fa0ae0036853e1cb45d7dad78 cae361fa146e5fc8f9546e60afb01f40538753282398d6483ad1ba6678345299 base.json
```
