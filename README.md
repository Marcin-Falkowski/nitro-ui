# Reproduce the review experiment

The reviewer ran the same files and commands against base `3e5d362bba2cb6b3ed095d19d4e99c290882e51a` and head `69a1fd7e2f1685c98f0963e7444fec975fe2c145`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385332257), run:

```sh
git worktree add --detach ../test-head 69a1fd7e2f1685c98f0963e7444fec975fe2c145
python3 experiment.py experiment.json ../test-head 69a1fd7e2f1685c98f0963e7444fec975fe2c145 01db408c005805325feeae6a3e3253a9ec624e09b1d5641865ba4cb0a7736fe7 head.json
git worktree add --detach ../test-base 3e5d362bba2cb6b3ed095d19d4e99c290882e51a
python3 experiment.py experiment.json ../test-base 3e5d362bba2cb6b3ed095d19d4e99c290882e51a 01db408c005805325feeae6a3e3253a9ec624e09b1d5641865ba4cb0a7736fe7 base.json
```
