# Reproduce the review experiment

The reviewer ran the same files and commands against base `bcb013c10260ee5ebfd681e419df7f80851db023` and head `1767ac6aeaf3ffacbd17cf11bb82cd4f48afd842`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48541872549), run:

```sh
git worktree add --detach ../test-head 1767ac6aeaf3ffacbd17cf11bb82cd4f48afd842
python3 experiment.py experiment.json ../test-head 1767ac6aeaf3ffacbd17cf11bb82cd4f48afd842 7417166c47f4a85785a6fa296316378cbf84d513ea0becfbc456a047b2b9b996 head.json
git worktree add --detach ../test-base bcb013c10260ee5ebfd681e419df7f80851db023
python3 experiment.py experiment.json ../test-base bcb013c10260ee5ebfd681e419df7f80851db023 7417166c47f4a85785a6fa296316378cbf84d513ea0becfbc456a047b2b9b996 base.json
```
