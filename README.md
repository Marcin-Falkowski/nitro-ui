# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `e1079a34fb17921eff5394c9baaa17aaa30fe1d2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48320757311), run:

```sh
git worktree add --detach ../test-head e1079a34fb17921eff5394c9baaa17aaa30fe1d2
python3 experiment.py experiment.json ../test-head e1079a34fb17921eff5394c9baaa17aaa30fe1d2 9b80cdf1a8ab9cfbaac2e39bd34bfed1f63048f1f992a50974759856c065554b head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 9b80cdf1a8ab9cfbaac2e39bd34bfed1f63048f1f992a50974759856c065554b base.json
```
