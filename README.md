# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `14cf27a058f676abca9cffee9db4187277dafb75`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47459487593), run:

```sh
git worktree add --detach ../test-head 14cf27a058f676abca9cffee9db4187277dafb75
python3 experiment.py experiment.json ../test-head 14cf27a058f676abca9cffee9db4187277dafb75 803913be6a98fa9b7cf369b619310391f5e2bb17fe36ddab6604c9844b8c8e28 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 803913be6a98fa9b7cf369b619310391f5e2bb17fe36ddab6604c9844b8c8e28 base.json
```
