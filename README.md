# Reproduce the review experiment

The reviewer ran the same files and commands against base `7fc20a2a49c7804b33cde0398cbee553a6f87079` and head `e47139ac2b4933a19943a1c2ae46775ec8a4148f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48349346057), run:

```sh
git worktree add --detach ../test-head e47139ac2b4933a19943a1c2ae46775ec8a4148f
python3 experiment.py experiment.json ../test-head e47139ac2b4933a19943a1c2ae46775ec8a4148f 2c934c2b83ef3b9f5991cbbf51a0cdaffcea7ae97bff06c897a9a4504e630f86 head.json
git worktree add --detach ../test-base 7fc20a2a49c7804b33cde0398cbee553a6f87079
python3 experiment.py experiment.json ../test-base 7fc20a2a49c7804b33cde0398cbee553a6f87079 2c934c2b83ef3b9f5991cbbf51a0cdaffcea7ae97bff06c897a9a4504e630f86 base.json
```
