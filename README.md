# Reproduce the review experiment

The reviewer ran the same files and commands against base `21fbe88dd32a22e922e949ccd181fb3445bb131b` and head `ac48c14d16b14a706bbea6632a0ae87c916dd94c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48415970822), run:

```sh
git worktree add --detach ../test-head ac48c14d16b14a706bbea6632a0ae87c916dd94c
python3 experiment.py experiment.json ../test-head ac48c14d16b14a706bbea6632a0ae87c916dd94c ad906083a53771765d85b5ff0ec9fe902e916decd61d4d0fad9293db9aa7c72d head.json
git worktree add --detach ../test-base 21fbe88dd32a22e922e949ccd181fb3445bb131b
python3 experiment.py experiment.json ../test-base 21fbe88dd32a22e922e949ccd181fb3445bb131b ad906083a53771765d85b5ff0ec9fe902e916decd61d4d0fad9293db9aa7c72d base.json
```
