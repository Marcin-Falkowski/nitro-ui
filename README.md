# Reproduce the review experiment

The reviewer ran the same files and commands against base `fe257bdc7fed923712b4157a579cba55a3b11cab` and head `5519bd6a2a42142882278271e5a703b1417e8fc5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47378037880), run:

```sh
git worktree add --detach ../test-head 5519bd6a2a42142882278271e5a703b1417e8fc5
python3 experiment.py experiment.json ../test-head 5519bd6a2a42142882278271e5a703b1417e8fc5 a23f69f391efafd5af91cfdac85a5c0b0bd06e4cb18368530a2f0a0096c252bc head.json
git worktree add --detach ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab
python3 experiment.py experiment.json ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab a23f69f391efafd5af91cfdac85a5c0b0bd06e4cb18368530a2f0a0096c252bc base.json
```
