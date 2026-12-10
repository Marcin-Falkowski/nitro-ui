# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `354730c7c039d57746037dc24d6bd668e06c7e62`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48541808569), run:

```sh
git worktree add --detach ../test-head 354730c7c039d57746037dc24d6bd668e06c7e62
python3 experiment.py experiment.json ../test-head 354730c7c039d57746037dc24d6bd668e06c7e62 78cd9d63a17566a1c3ac5403a248b0c5bb00c0d38e3a54607d00977e98902160 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 78cd9d63a17566a1c3ac5403a248b0c5bb00c0d38e3a54607d00977e98902160 base.json
```
