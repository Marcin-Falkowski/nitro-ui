# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `e45596f2edf011b5a90cbe033f8e32eead928cae`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505528113), run:

```sh
git worktree add --detach ../test-head e45596f2edf011b5a90cbe033f8e32eead928cae
python3 experiment.py experiment.json ../test-head e45596f2edf011b5a90cbe033f8e32eead928cae 87ee5f1b00e43cd57b196204a58c36af39afc17d9794df496565edbca48ca740 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 87ee5f1b00e43cd57b196204a58c36af39afc17d9794df496565edbca48ca740 base.json
```
