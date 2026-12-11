# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5c904ad3dc8fab08cc56a9d40e4eaedcd035be91`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48767776797), run:

```sh
git worktree add --detach ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91
python3 experiment.py experiment.json ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91 68a044f7bf46eba316e2219e585be7bcee1e89195857e84af55a0b152bd23b05 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 68a044f7bf46eba316e2219e585be7bcee1e89195857e84af55a0b152bd23b05 base.json
```
