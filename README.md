# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `ddc39438870da9a44e54b1dc6a0000b3b7819ed3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48329890154), run:

```sh
git worktree add --detach ../test-head ddc39438870da9a44e54b1dc6a0000b3b7819ed3
python3 experiment.py experiment.json ../test-head ddc39438870da9a44e54b1dc6a0000b3b7819ed3 42e6229b3313074257475c65b8a0f35395d390759c8a9e6ea27b0c10293824ed head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 42e6229b3313074257475c65b8a0f35395d390759c8a9e6ea27b0c10293824ed base.json
```
