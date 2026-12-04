# Reproduce the review experiment

The reviewer ran the same files and commands against base `bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59` and head `12c5734548ce336450c0c3ce97f423f1204260c6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47388100933), run:

```sh
git worktree add --detach ../test-head 12c5734548ce336450c0c3ce97f423f1204260c6
python3 experiment.py experiment.json ../test-head 12c5734548ce336450c0c3ce97f423f1204260c6 330c917a7ab578e77ad5a00897df203fa74df55732806daf63c53c046fbd9b01 head.json
git worktree add --detach ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59
python3 experiment.py experiment.json ../test-base bd1b1cc9a5e2f3e5a570c14256acbfaa877d0d59 330c917a7ab578e77ad5a00897df203fa74df55732806daf63c53c046fbd9b01 base.json
```
