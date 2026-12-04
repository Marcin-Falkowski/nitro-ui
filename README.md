# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `981c77999f6d35cabf387a2592ef344fa8251fcc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47398100321), run:

```sh
git worktree add --detach ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc
python3 experiment.py experiment.json ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc 23dfed2b1d5ea736893c4540782d6f3870614f474df7c308c6b8d2c39d60121c head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 23dfed2b1d5ea736893c4540782d6f3870614f474df7c308c6b8d2c39d60121c base.json
```
