# Reproduce the review experiment

The reviewer ran the same files and commands against base `fe257bdc7fed923712b4157a579cba55a3b11cab` and head `5519bd6a2a42142882278271e5a703b1417e8fc5`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47377315429), run:

```sh
git worktree add --detach ../test-head 5519bd6a2a42142882278271e5a703b1417e8fc5
python3 experiment.py experiment.json ../test-head 5519bd6a2a42142882278271e5a703b1417e8fc5 1b664db044a356e3ff7ec83f22a1242afae070588ae50f5547d000eee07c8748 head.json
git worktree add --detach ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab
python3 experiment.py experiment.json ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab 1b664db044a356e3ff7ec83f22a1242afae070588ae50f5547d000eee07c8748 base.json
```
