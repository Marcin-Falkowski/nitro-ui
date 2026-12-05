# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `14cf27a058f676abca9cffee9db4187277dafb75`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47459826931), run:

```sh
git worktree add --detach ../test-head 14cf27a058f676abca9cffee9db4187277dafb75
python3 experiment.py experiment.json ../test-head 14cf27a058f676abca9cffee9db4187277dafb75 9c3c0504249bb44556fb436b54a355bc1c0f7129fc8c10de9e450d7b77add41a head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9c3c0504249bb44556fb436b54a355bc1c0f7129fc8c10de9e450d7b77add41a base.json
```
