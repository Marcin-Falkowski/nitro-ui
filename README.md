# Reproduce the review experiment

The reviewer ran the same files and commands against base `5b65875606985e607052041543317d9ecb40120b` and head `415990353d58d6c4ce252a9b59803c057fd93485`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48646971377), run:

```sh
git worktree add --detach ../test-head 415990353d58d6c4ce252a9b59803c057fd93485
python3 experiment.py experiment.json ../test-head 415990353d58d6c4ce252a9b59803c057fd93485 5aa49b8a5bb515d47823a4be726d9bca71615351232e6f05db8608637e322296 head.json
git worktree add --detach ../test-base 5b65875606985e607052041543317d9ecb40120b
python3 experiment.py experiment.json ../test-base 5b65875606985e607052041543317d9ecb40120b 5aa49b8a5bb515d47823a4be726d9bca71615351232e6f05db8608637e322296 base.json
```
