# Reproduce the review experiment

The reviewer ran the same files and commands against base `bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59` and head `073e14bf787f95e11ec065f370405195c7512e36`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47402000321), run:

```sh
git worktree add --detach ../test-head 073e14bf787f95e11ec065f370405195c7512e36
python3 experiment.py experiment.json ../test-head 073e14bf787f95e11ec065f370405195c7512e36 a78847ce742c87c0defa0626e7af24c42c3064de3d1e524c5a6a9bf2a606a641 head.json
git worktree add --detach ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59
python3 experiment.py experiment.json ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59 a78847ce742c87c0defa0626e7af24c42c3064de3d1e524c5a6a9bf2a606a641 base.json
```
