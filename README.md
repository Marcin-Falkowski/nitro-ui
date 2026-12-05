# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `0a47972f9e17de43edab85a47c8ef1e40ff72fae`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505825203), run:

```sh
git worktree add --detach ../test-head 0a47972f9e17de43edab85a47c8ef1e40ff72fae
python3 experiment.py experiment.json ../test-head 0a47972f9e17de43edab85a47c8ef1e40ff72fae 2720c23d9ebc556fc96fb63a4220af789b861fc62977076843453764777a452e head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 2720c23d9ebc556fc96fb63a4220af789b861fc62977076843453764777a452e base.json
```
