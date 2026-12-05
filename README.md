# Reproduce the review experiment

The reviewer ran the same files and commands against base `5bacf3f663427a45a061c36bdebf383e73f0f3ff` and head `08c1b35a69978fe306167dee0be699aee9358f4e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47536143588), run:

```sh
git worktree add --detach ../test-head 08c1b35a69978fe306167dee0be699aee9358f4e
python3 experiment.py experiment.json ../test-head 08c1b35a69978fe306167dee0be699aee9358f4e 3b2050a2c329178ede1397d734e35581f88ccf530eaa9914f4b1687bacd89690 head.json
git worktree add --detach ../test-base 5bacf3f663427a45a061c36bdebf383e73f0f3ff
python3 experiment.py experiment.json ../test-base 5bacf3f663427a45a061c36bdebf383e73f0f3ff 3b2050a2c329178ede1397d734e35581f88ccf530eaa9914f4b1687bacd89690 base.json
```
