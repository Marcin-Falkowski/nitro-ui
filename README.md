# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `0a47972f9e17de43edab85a47c8ef1e40ff72fae`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506305435), run:

```sh
git worktree add --detach ../test-head 0a47972f9e17de43edab85a47c8ef1e40ff72fae
python3 experiment.py experiment.json ../test-head 0a47972f9e17de43edab85a47c8ef1e40ff72fae 9183a881523e801e3d2c2d193110b4d9d576cf748526397645d2d2705c20823c head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9183a881523e801e3d2c2d193110b4d9d576cf748526397645d2d2705c20823c base.json
```
