# Reproduce the review experiment

The reviewer ran the same files and commands against base `bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59` and head `5809193b80dc17fc54bb11fdd0310fb0db8b51c9`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47387550097), run:

```sh
git worktree add --detach ../test-head 5809193b80dc17fc54bb11fdd0310fb0db8b51c9
python3 experiment.py experiment.json ../test-head 5809193b80dc17fc54bb11fdd0310fb0db8b51c9 740ef101a90208de99cc076f58b04d4fa5874a45168082389f04286dec24818f head.json
git worktree add --detach ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59
python3 experiment.py experiment.json ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59 740ef101a90208de99cc076f58b04d4fa5874a45168082389f04286dec24818f base.json
```
