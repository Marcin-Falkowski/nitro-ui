# Reproduce the review experiment

The reviewer ran the same files and commands against base `8baadd97bb7370e46cc311d1940c3035a99dac8d` and head `858d4894837c936b718849d0b8b8e58fa0ad6536`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48491075532), run:

```sh
git worktree add --detach ../test-head 858d4894837c936b718849d0b8b8e58fa0ad6536
python3 experiment.py experiment.json ../test-head 858d4894837c936b718849d0b8b8e58fa0ad6536 bab7cd404085b89ec8f9eb824413444661e2c928981203ab2c6059dc58ba76e8 head.json
git worktree add --detach ../test-base 8baadd97bb7370e46cc311d1940c3035a99dac8d
python3 experiment.py experiment.json ../test-base 8baadd97bb7370e46cc311d1940c3035a99dac8d bab7cd404085b89ec8f9eb824413444661e2c928981203ab2c6059dc58ba76e8 base.json
```
