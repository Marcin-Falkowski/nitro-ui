# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `c89bdbfb17c7e041554810f29019cc0adbe1af90`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48475587650), run:

```sh
git worktree add --detach ../test-head c89bdbfb17c7e041554810f29019cc0adbe1af90
python3 experiment.py experiment.json ../test-head c89bdbfb17c7e041554810f29019cc0adbe1af90 db41bea54ad0fde4980a651df9a044f2b283054b58940e56a147ef47a52fd208 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 db41bea54ad0fde4980a651df9a044f2b283054b58940e56a147ef47a52fd208 base.json
```
