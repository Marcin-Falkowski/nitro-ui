# Reproduce the review experiment

The reviewer ran the same files and commands against base `b8553c04847b5dc43891164dc8731dc7e8e731a5` and head `2c1bba02c0de9069db0a0e5bf252a7817a3ff118`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48495688263), run:

```sh
git worktree add --detach ../test-head 2c1bba02c0de9069db0a0e5bf252a7817a3ff118
python3 experiment.py experiment.json ../test-head 2c1bba02c0de9069db0a0e5bf252a7817a3ff118 4b22d843a76a010aeb6417431faaa0957c9d19d49e52e3473d0be754f5ee3ee2 head.json
git worktree add --detach ../test-base b8553c04847b5dc43891164dc8731dc7e8e731a5
python3 experiment.py experiment.json ../test-base b8553c04847b5dc43891164dc8731dc7e8e731a5 4b22d843a76a010aeb6417431faaa0957c9d19d49e52e3473d0be754f5ee3ee2 base.json
```
