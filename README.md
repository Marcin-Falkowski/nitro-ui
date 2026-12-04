# Reproduce the review experiment

The reviewer ran the same files and commands against base `bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59` and head `073e14bf787f95e11ec065f370405195c7512e36`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47403147260), run:

```sh
git worktree add --detach ../test-head 073e14bf787f95e11ec065f370405195c7512e36
python3 experiment.py experiment.json ../test-head 073e14bf787f95e11ec065f370405195c7512e36 2a5f9911e199602aa606e10625dc0ae6d4e5dc3d05ceda83466676a4bba8898e head.json
git worktree add --detach ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59
python3 experiment.py experiment.json ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59 2a5f9911e199602aa606e10625dc0ae6d4e5dc3d05ceda83466676a4bba8898e base.json
```
