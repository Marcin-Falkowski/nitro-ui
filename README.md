# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `8660d81c3b4505071c567a31c501a8cdb690b373`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48475326345), run:

```sh
git worktree add --detach ../test-head 8660d81c3b4505071c567a31c501a8cdb690b373
python3 experiment.py experiment.json ../test-head 8660d81c3b4505071c567a31c501a8cdb690b373 e1bc83faf73dd01f3ec36172cec271aef730e26d572fcb2e49b1775d81925583 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 e1bc83faf73dd01f3ec36172cec271aef730e26d572fcb2e49b1775d81925583 base.json
```
