# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `981c77999f6d35cabf387a2592ef344fa8251fcc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47395820747), run:

```sh
git worktree add --detach ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc
python3 experiment.py experiment.json ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc b65cb673504062d1532c14d7fb80fcd2d4f716470ea90b37708f0804454035cb head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 b65cb673504062d1532c14d7fb80fcd2d4f716470ea90b37708f0804454035cb base.json
```
