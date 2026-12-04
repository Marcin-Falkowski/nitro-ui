# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `a04405a398e6cd3c50d7062e29518968308ab0c1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47423777010), run:

```sh
git worktree add --detach ../test-head a04405a398e6cd3c50d7062e29518968308ab0c1
python3 experiment.py experiment.json ../test-head a04405a398e6cd3c50d7062e29518968308ab0c1 887877c01f2572a5ddf2070d664a8e3c77e31e414c1b98309d1524b2e046da54 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 887877c01f2572a5ddf2070d664a8e3c77e31e414c1b98309d1524b2e046da54 base.json
```
