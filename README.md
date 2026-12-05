# Reproduce the review experiment

The reviewer ran the same files and commands against base `436aae3127d72e2916dbb4a3a010f88a02e8f19c` and head `c8e60608cf3059515cdbf365f29c0b587382971b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47378280220), run:

```sh
git worktree add --detach ../test-head c8e60608cf3059515cdbf365f29c0b587382971b
python3 experiment.py experiment.json ../test-head c8e60608cf3059515cdbf365f29c0b587382971b a75804c0b1e2ef97298a488611c6db2fb1a6f98491b7162b3474219f05a97a60 head.json
git worktree add --detach ../test-base 436aae3127d72e2916dbb4a3a010f88a02e8f19c
python3 experiment.py experiment.json ../test-base 436aae3127d72e2916dbb4a3a010f88a02e8f19c a75804c0b1e2ef97298a488611c6db2fb1a6f98491b7162b3474219f05a97a60 base.json
```
