# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `7d3a8084e6ed69ae49cf060c5f7fb8914553a01f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47381109301), run:

```sh
git worktree add --detach ../test-head 7d3a8084e6ed69ae49cf060c5f7fb8914553a01f
python3 experiment.py experiment.json ../test-head 7d3a8084e6ed69ae49cf060c5f7fb8914553a01f 8bf4b40b596c864a703de26ce716c62596ad29c2bbb5ae2c34ecbfa6daa4da19 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 8bf4b40b596c864a703de26ce716c62596ad29c2bbb5ae2c34ecbfa6daa4da19 base.json
```
