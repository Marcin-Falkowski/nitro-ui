# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5c904ad3dc8fab08cc56a9d40e4eaedcd035be91`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48765983291), run:

```sh
git worktree add --detach ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91
python3 experiment.py experiment.json ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91 f532227b91590d298c0a926dd80d93af6ca153b8aecf9c3b2e32db1afe8becf4 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb f532227b91590d298c0a926dd80d93af6ca153b8aecf9c3b2e32db1afe8becf4 base.json
```
