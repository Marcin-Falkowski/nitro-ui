# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `601169248de35f0bbd47a9d90b1c0a4e5f023540`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505631545), run:

```sh
git worktree add --detach ../test-head 601169248de35f0bbd47a9d90b1c0a4e5f023540
python3 experiment.py experiment.json ../test-head 601169248de35f0bbd47a9d90b1c0a4e5f023540 2ab479caad835df66fb767db73e1f9636765d4f06725718966f239a431f1bd32 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 2ab479caad835df66fb767db73e1f9636765d4f06725718966f239a431f1bd32 base.json
```
