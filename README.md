# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `981c77999f6d35cabf387a2592ef344fa8251fcc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47382091354), run:

```sh
git worktree add --detach ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc
python3 experiment.py experiment.json ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc 92ca70275271d430d3e5d3e3e063695bd8109a1125f2f9519043b599fdea6061 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 92ca70275271d430d3e5d3e3e063695bd8109a1125f2f9519043b599fdea6061 base.json
```
