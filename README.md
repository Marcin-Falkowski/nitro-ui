# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `91e07d75a43d6b26b889b5799e7be58297aad8a6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47505516445), run:

```sh
git worktree add --detach ../test-head 91e07d75a43d6b26b889b5799e7be58297aad8a6
python3 experiment.py experiment.json ../test-head 91e07d75a43d6b26b889b5799e7be58297aad8a6 1bba3749e3835e8a04221c18f81abf57b7329cf2661750d65d4a23040d6761de head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 1bba3749e3835e8a04221c18f81abf57b7329cf2661750d65d4a23040d6761de base.json
```
