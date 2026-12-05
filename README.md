# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `91707a33ab4a3eced435cb08560ed344f371951e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47486883083), run:

```sh
git worktree add --detach ../test-head 91707a33ab4a3eced435cb08560ed344f371951e
python3 experiment.py experiment.json ../test-head 91707a33ab4a3eced435cb08560ed344f371951e db7b604e34848c6edd92ae4257e8e226017435ccc6432e29c97d006593149771 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 db7b604e34848c6edd92ae4257e8e226017435ccc6432e29c97d006593149771 base.json
```
