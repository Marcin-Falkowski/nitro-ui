# Reproduce the review experiment

The reviewer ran the same files and commands against base `5bacf3f663427a45a061c36bdebf383e73f0f3ff` and head `4ea3fbc6d78796d9a809eb0db90f4b98817cd8be`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47551623592), run:

```sh
git worktree add --detach ../test-head 4ea3fbc6d78796d9a809eb0db90f4b98817cd8be
python3 experiment.py experiment.json ../test-head 4ea3fbc6d78796d9a809eb0db90f4b98817cd8be 001724a61ed4c44ca5d6a378ae536a181a165d973a6a2e385681fd8b0be1761b head.json
git worktree add --detach ../test-base 5bacf3f663427a45a061c36bdebf383e73f0f3ff
python3 experiment.py experiment.json ../test-base 5bacf3f663427a45a061c36bdebf383e73f0f3ff 001724a61ed4c44ca5d6a378ae536a181a165d973a6a2e385681fd8b0be1761b base.json
```
