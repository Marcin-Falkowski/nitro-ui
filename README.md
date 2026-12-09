# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d462c76e77fdb9225004b9da276f9e939e2ec42` and head `0a32c2f7f15772c5b9496fd27bdbc8d39745025c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48294705381), run:

```sh
git worktree add --detach ../test-head 0a32c2f7f15772c5b9496fd27bdbc8d39745025c
python3 experiment.py experiment.json ../test-head 0a32c2f7f15772c5b9496fd27bdbc8d39745025c ba7e5795fe5c19252ca3a34258a2e88c1f4953fdea026024c81e83d5ed37b1ef head.json
git worktree add --detach ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42
python3 experiment.py experiment.json ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42 ba7e5795fe5c19252ca3a34258a2e88c1f4953fdea026024c81e83d5ed37b1ef base.json
```
