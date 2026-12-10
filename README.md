# Reproduce the review experiment

The reviewer ran the same files and commands against base `454eaf738cfb48cc8663936dacd8aea6c0fa0c9e` and head `f913ff088418a7177ff72ed0f2a32017d9267df1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48459828573), run:

```sh
git worktree add --detach ../test-head f913ff088418a7177ff72ed0f2a32017d9267df1
python3 experiment.py experiment.json ../test-head f913ff088418a7177ff72ed0f2a32017d9267df1 f52fb1d65846368b42ccb1404add32e88bac83f337c7e94752ad8fa4a971263f head.json
git worktree add --detach ../test-base 454eaf738cfb48cc8663936dacd8aea6c0fa0c9e
python3 experiment.py experiment.json ../test-base 454eaf738cfb48cc8663936dacd8aea6c0fa0c9e f52fb1d65846368b42ccb1404add32e88bac83f337c7e94752ad8fa4a971263f base.json
```
