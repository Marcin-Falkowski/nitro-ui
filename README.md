# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `729a1392a89a0458814f90467df82dcbaa531b39`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48475437332), run:

```sh
git worktree add --detach ../test-head 729a1392a89a0458814f90467df82dcbaa531b39
python3 experiment.py experiment.json ../test-head 729a1392a89a0458814f90467df82dcbaa531b39 d240b629e114a4bbba989de2d5e57b00fff30be0019926965903eb32735c6260 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 d240b629e114a4bbba989de2d5e57b00fff30be0019926965903eb32735c6260 base.json
```
