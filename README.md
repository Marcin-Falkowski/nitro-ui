# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `0c5719a2d2f72808ec5e35ec1a43445b8fd719bf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47500720875), run:

```sh
git worktree add --detach ../test-head 0c5719a2d2f72808ec5e35ec1a43445b8fd719bf
python3 experiment.py experiment.json ../test-head 0c5719a2d2f72808ec5e35ec1a43445b8fd719bf 8a5b34e09784ca81982f39f4988c203e33cb6caea3ddb83c9054a8c7aebedecc head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 8a5b34e09784ca81982f39f4988c203e33cb6caea3ddb83c9054a8c7aebedecc base.json
```
