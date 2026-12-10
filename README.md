# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `c89bdbfb17c7e041554810f29019cc0adbe1af90`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48476414011), run:

```sh
git worktree add --detach ../test-head c89bdbfb17c7e041554810f29019cc0adbe1af90
python3 experiment.py experiment.json ../test-head c89bdbfb17c7e041554810f29019cc0adbe1af90 4e56d7280a428aa468ff98e786c6ecb20cba6e122961456d06c90b191985b687 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 4e56d7280a428aa468ff98e786c6ecb20cba6e122961456d06c90b191985b687 base.json
```
