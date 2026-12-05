# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `601169248de35f0bbd47a9d90b1c0a4e5f023540`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505841907), run:

```sh
git worktree add --detach ../test-head 601169248de35f0bbd47a9d90b1c0a4e5f023540
python3 experiment.py experiment.json ../test-head 601169248de35f0bbd47a9d90b1c0a4e5f023540 24bcf95c3ea4f45c987328ac255c9d25dc724015d122e359872e3b3136ee56e3 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 24bcf95c3ea4f45c987328ac255c9d25dc724015d122e359872e3b3136ee56e3 base.json
```
