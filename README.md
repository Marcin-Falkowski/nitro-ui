# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `9cc7ce08f57d9b0549c043ba77eca9b1b838ead4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48324047444), run:

```sh
git worktree add --detach ../test-head 9cc7ce08f57d9b0549c043ba77eca9b1b838ead4
python3 experiment.py experiment.json ../test-head 9cc7ce08f57d9b0549c043ba77eca9b1b838ead4 441219a9091bdc1a75c8601170c4112d36c45c3351fdc4393396bc0c4eac6bfc head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 441219a9091bdc1a75c8601170c4112d36c45c3351fdc4393396bc0c4eac6bfc base.json
```
