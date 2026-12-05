# Reproduce the review experiment

The reviewer ran the same files and commands against base `accbd10393c1e3a2310a7032d48376e04b549ec6` and head `b5a2d2f8278dbdd3922cd4f259c02cada1388409`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460908106), run:

```sh
git worktree add --detach ../test-head b5a2d2f8278dbdd3922cd4f259c02cada1388409
python3 experiment.py experiment.json ../test-head b5a2d2f8278dbdd3922cd4f259c02cada1388409 2aa82c10d1c87b624e2532db1b267ef3fd018e9d0f521dca7773d5f48e68d209 head.json
git worktree add --detach ../test-base accbd10393c1e3a2310a7032d48376e04b549ec6
python3 experiment.py experiment.json ../test-base accbd10393c1e3a2310a7032d48376e04b549ec6 2aa82c10d1c87b624e2532db1b267ef3fd018e9d0f521dca7773d5f48e68d209 base.json
```
