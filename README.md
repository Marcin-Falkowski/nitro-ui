# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `3c16fa34b6212daa7cd4e6be3c4ec9ba9a45a7a3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47381355473), run:

```sh
git worktree add --detach ../test-head 3c16fa34b6212daa7cd4e6be3c4ec9ba9a45a7a3
python3 experiment.py experiment.json ../test-head 3c16fa34b6212daa7cd4e6be3c4ec9ba9a45a7a3 d833097d8aade3165e3c7ae4e2b67c2346c093d7b395f0e6547f4f17e2ae207d head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 d833097d8aade3165e3c7ae4e2b67c2346c093d7b395f0e6547f4f17e2ae207d base.json
```
