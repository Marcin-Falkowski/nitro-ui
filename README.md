# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `14cf27a058f676abca9cffee9db4187277dafb75`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460925836), run:

```sh
git worktree add --detach ../test-head 14cf27a058f676abca9cffee9db4187277dafb75
python3 experiment.py experiment.json ../test-head 14cf27a058f676abca9cffee9db4187277dafb75 9ad3d21e8c8d9bbe9e0cd7fa03d9071d1e9ef459d6576d07354f16726f229cbc head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9ad3d21e8c8d9bbe9e0cd7fa03d9071d1e9ef459d6576d07354f16726f229cbc base.json
```
