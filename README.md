# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `7fb9716159ce29d5922c046453906b00f8c730cc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781889152), run:

```sh
git worktree add --detach ../test-head 7fb9716159ce29d5922c046453906b00f8c730cc
python3 experiment.py experiment.json ../test-head 7fb9716159ce29d5922c046453906b00f8c730cc 179b7527d5c5ee0b8481cf5db17157536341f4e8641037b6e2f02579d789e880 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 179b7527d5c5ee0b8481cf5db17157536341f4e8641037b6e2f02579d789e880 base.json
```
