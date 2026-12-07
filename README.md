# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `3b458aec614e3c39bfb3265f16a39b3dc92c21e5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47793587335), run:

```sh
git worktree add --detach ../test-head 3b458aec614e3c39bfb3265f16a39b3dc92c21e5
python3 experiment.py experiment.json ../test-head 3b458aec614e3c39bfb3265f16a39b3dc92c21e5 83e428e71997ccde18364643a09aff1b8475b8466f555bf254d215464beb9d56 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 83e428e71997ccde18364643a09aff1b8475b8466f555bf254d215464beb9d56 base.json
```
