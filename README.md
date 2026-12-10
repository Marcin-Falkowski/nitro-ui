# Reproduce the review experiment

The reviewer ran the same files and commands against base `48291dac9c37103e3d930f9b5511e5a8f1acffc4` and head `0ea18972a81f6aebdb64b4b86ee057ce389eab77`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48593893896), run:

```sh
git worktree add --detach ../test-head 0ea18972a81f6aebdb64b4b86ee057ce389eab77
python3 experiment.py experiment.json ../test-head 0ea18972a81f6aebdb64b4b86ee057ce389eab77 ff009cca4728d59d3a299ee271f4ae11d4a13235cb4a362f256731be365a5513 head.json
git worktree add --detach ../test-base 48291dac9c37103e3d930f9b5511e5a8f1acffc4
python3 experiment.py experiment.json ../test-base 48291dac9c37103e3d930f9b5511e5a8f1acffc4 ff009cca4728d59d3a299ee271f4ae11d4a13235cb4a362f256731be365a5513 base.json
```
