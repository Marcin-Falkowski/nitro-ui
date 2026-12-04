# Reproduce the review experiment

The reviewer ran the same files and commands against base `d1e2b86b08fbf925d7249ee397598be51bfc0e08` and head `4f522e118ccac711bec365a96cd6d8f2e796b133`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47315809683), run:

```sh
git worktree add --detach ../test-head 4f522e118ccac711bec365a96cd6d8f2e796b133
python3 experiment.py experiment.json ../test-head 4f522e118ccac711bec365a96cd6d8f2e796b133 19ee1d0241a6b683c0439e1ceb3e7b36761388a743177e33d55fcb28cf786625 head.json
git worktree add --detach ../test-base d1e2b86b08fbf925d7249ee397598be51bfc0e08
python3 experiment.py experiment.json ../test-base d1e2b86b08fbf925d7249ee397598be51bfc0e08 19ee1d0241a6b683c0439e1ceb3e7b36761388a743177e33d55fcb28cf786625 base.json
```
