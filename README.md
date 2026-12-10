# Reproduce the review experiment

The reviewer ran the same files and commands against base `48291dac9c37103e3d930f9b5511e5a8f1acffc4` and head `0ea18972a81f6aebdb64b4b86ee057ce389eab77`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48596292800), run:

```sh
git worktree add --detach ../test-head 0ea18972a81f6aebdb64b4b86ee057ce389eab77
python3 experiment.py experiment.json ../test-head 0ea18972a81f6aebdb64b4b86ee057ce389eab77 6ad02feea0749847efcdcaa84222d18bb22abea6389ee5470281c973331d6ab3 head.json
git worktree add --detach ../test-base 48291dac9c37103e3d930f9b5511e5a8f1acffc4
python3 experiment.py experiment.json ../test-base 48291dac9c37103e3d930f9b5511e5a8f1acffc4 6ad02feea0749847efcdcaa84222d18bb22abea6389ee5470281c973331d6ab3 base.json
```
