# Reproduce the review experiment

The reviewer ran the same files and commands against base `a0093254085026516efb1f39e55fd69e5967b3d2` and head `e49e3635449054e2c3e723118e70492a57abfcd4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48531573068), run:

```sh
git worktree add --detach ../test-head e49e3635449054e2c3e723118e70492a57abfcd4
python3 experiment.py experiment.json ../test-head e49e3635449054e2c3e723118e70492a57abfcd4 6a9953f490388e3a1bfbc6acd626953e56a254002b09c37cf32db20f3faf2888 head.json
git worktree add --detach ../test-base a0093254085026516efb1f39e55fd69e5967b3d2
python3 experiment.py experiment.json ../test-base a0093254085026516efb1f39e55fd69e5967b3d2 6a9953f490388e3a1bfbc6acd626953e56a254002b09c37cf32db20f3faf2888 base.json
```
