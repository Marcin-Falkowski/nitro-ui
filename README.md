# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `16a33064d93de185103599f624323dd2703ec1b4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48332224643), run:

```sh
git worktree add --detach ../test-head 16a33064d93de185103599f624323dd2703ec1b4
python3 experiment.py experiment.json ../test-head 16a33064d93de185103599f624323dd2703ec1b4 bf2ac99563fae701a06a5f50741e25bd9c99606403537be73a8648a7df921a47 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 bf2ac99563fae701a06a5f50741e25bd9c99606403537be73a8648a7df921a47 base.json
```
