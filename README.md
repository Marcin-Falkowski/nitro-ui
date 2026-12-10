# Reproduce the review experiment

The reviewer ran the same files and commands against base `d0c4ccb96e9de7526045bb56de86c8aa8208e184` and head `01b282174d72122b54f9c4c53165a637aacfda3c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48491593470), run:

```sh
git worktree add --detach ../test-head 01b282174d72122b54f9c4c53165a637aacfda3c
python3 experiment.py experiment.json ../test-head 01b282174d72122b54f9c4c53165a637aacfda3c 559eddcd757bcc31dfa26a1cb1254c666ed74611cac5ea27bf2b16d7c225a68a head.json
git worktree add --detach ../test-base d0c4ccb96e9de7526045bb56de86c8aa8208e184
python3 experiment.py experiment.json ../test-base d0c4ccb96e9de7526045bb56de86c8aa8208e184 559eddcd757bcc31dfa26a1cb1254c666ed74611cac5ea27bf2b16d7c225a68a base.json
```
