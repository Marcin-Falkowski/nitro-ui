# Reproduce the review experiment

The reviewer ran the same files and commands against base `988527532ef4adcbc5aceaa8c26eb8678fc4ffb3` and head `2549b00d606618885d98f92d9e4e8327307b16f1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48355990560), run:

```sh
git worktree add --detach ../test-head 2549b00d606618885d98f92d9e4e8327307b16f1
python3 experiment.py experiment.json ../test-head 2549b00d606618885d98f92d9e4e8327307b16f1 4f8b04c124878dd52192b7ef39c1bde3c6934d9fd29392ea17157cd55d198250 head.json
git worktree add --detach ../test-base 988527532ef4adcbc5aceaa8c26eb8678fc4ffb3
python3 experiment.py experiment.json ../test-base 988527532ef4adcbc5aceaa8c26eb8678fc4ffb3 4f8b04c124878dd52192b7ef39c1bde3c6934d9fd29392ea17157cd55d198250 base.json
```
