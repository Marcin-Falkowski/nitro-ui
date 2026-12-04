# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `981c77999f6d35cabf387a2592ef344fa8251fcc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385756795), run:

```sh
git worktree add --detach ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc
python3 experiment.py experiment.json ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc 3269afd95525923c5c32e4f43a6ad544c95d4b220610df2366228d98f0a2d6d0 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 3269afd95525923c5c32e4f43a6ad544c95d4b220610df2366228d98f0a2d6d0 base.json
```
