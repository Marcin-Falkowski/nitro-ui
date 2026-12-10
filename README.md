# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `16a33064d93de185103599f624323dd2703ec1b4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48350795027), run:

```sh
git worktree add --detach ../test-head 16a33064d93de185103599f624323dd2703ec1b4
python3 experiment.py experiment.json ../test-head 16a33064d93de185103599f624323dd2703ec1b4 199cd3f05625fa100e286c493ae70a8374edf07ff1f98516c8bb792d1348b0d0 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 199cd3f05625fa100e286c493ae70a8374edf07ff1f98516c8bb792d1348b0d0 base.json
```
