# Reproduce the review experiment

The reviewer ran the same files and commands against base `bcb013c10260ee5ebfd681e419df7f80851db023` and head `729a1392a89a0458814f90467df82dcbaa531b39`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48599363380), run:

```sh
git worktree add --detach ../test-head 729a1392a89a0458814f90467df82dcbaa531b39
python3 experiment.py experiment.json ../test-head 729a1392a89a0458814f90467df82dcbaa531b39 2824fb9d66b729cd3ca0cdf25ff21dfcfb8eea160dbc40fe064a73c398f4db87 head.json
git worktree add --detach ../test-base bcb013c10260ee5ebfd681e419df7f80851db023
python3 experiment.py experiment.json ../test-base bcb013c10260ee5ebfd681e419df7f80851db023 2824fb9d66b729cd3ca0cdf25ff21dfcfb8eea160dbc40fe064a73c398f4db87 base.json
```
