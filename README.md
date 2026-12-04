# Reproduce the review experiment

The reviewer ran the same files and commands against base `4fb4560083a64bc5698ce9edf85e17956a9a331c` and head `66be297cb760ba60106fca7df2c9216fc78e1a1e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47350251381), run:

```sh
git worktree add --detach ../test-head 66be297cb760ba60106fca7df2c9216fc78e1a1e
python3 experiment.py experiment.json ../test-head 66be297cb760ba60106fca7df2c9216fc78e1a1e 7d46cae5948e4b19d031768eb108bf8650168d4640047eeb3402bb8ca2b9ac7e head.json
git worktree add --detach ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c
python3 experiment.py experiment.json ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c 7d46cae5948e4b19d031768eb108bf8650168d4640047eeb3402bb8ca2b9ac7e base.json
```
