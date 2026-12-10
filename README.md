# Reproduce the review experiment

The reviewer ran the same files and commands against base `5b65875606985e607052041543317d9ecb40120b` and head `415990353d58d6c4ce252a9b59803c057fd93485`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48642129136), run:

```sh
git worktree add --detach ../test-head 415990353d58d6c4ce252a9b59803c057fd93485
python3 experiment.py experiment.json ../test-head 415990353d58d6c4ce252a9b59803c057fd93485 a976f505c07becfe4d8c34eb51b505cd6bcd34f95bc7e2dbaeb7a29074b35283 head.json
git worktree add --detach ../test-base 5b65875606985e607052041543317d9ecb40120b
python3 experiment.py experiment.json ../test-base 5b65875606985e607052041543317d9ecb40120b a976f505c07becfe4d8c34eb51b505cd6bcd34f95bc7e2dbaeb7a29074b35283 base.json
```
