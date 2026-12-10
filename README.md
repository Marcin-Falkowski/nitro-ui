# Reproduce the review experiment

The reviewer ran the same files and commands against base `a0093254085026516efb1f39e55fd69e5967b3d2` and head `e49e3635449054e2c3e723118e70492a57abfcd4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48523356993), run:

```sh
git worktree add --detach ../test-head e49e3635449054e2c3e723118e70492a57abfcd4
python3 experiment.py experiment.json ../test-head e49e3635449054e2c3e723118e70492a57abfcd4 7d5c7042ca00cd0fdd00f23acb0c5074cc828fdeef42091929c975a780c01af2 head.json
git worktree add --detach ../test-base a0093254085026516efb1f39e55fd69e5967b3d2
python3 experiment.py experiment.json ../test-base a0093254085026516efb1f39e55fd69e5967b3d2 7d5c7042ca00cd0fdd00f23acb0c5074cc828fdeef42091929c975a780c01af2 base.json
```
