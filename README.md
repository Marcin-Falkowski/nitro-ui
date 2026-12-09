# Reproduce the review experiment

The reviewer ran the same files and commands against base `b8553c04847b5dc43891164dc8731dc7e8e731a5` and head `9e9d68eb48ae273ad0e719ecaa24d09d959ccfe8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48413557074), run:

```sh
git worktree add --detach ../test-head 9e9d68eb48ae273ad0e719ecaa24d09d959ccfe8
python3 experiment.py experiment.json ../test-head 9e9d68eb48ae273ad0e719ecaa24d09d959ccfe8 ec6216309f91c97e839b588c1363d5e5d215b4686e425eceeab6aa2b67a0e4e5 head.json
git worktree add --detach ../test-base b8553c04847b5dc43891164dc8731dc7e8e731a5
python3 experiment.py experiment.json ../test-base b8553c04847b5dc43891164dc8731dc7e8e731a5 ec6216309f91c97e839b588c1363d5e5d215b4686e425eceeab6aa2b67a0e4e5 base.json
```
