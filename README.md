# Reproduce the review experiment

The reviewer ran the same files and commands against base `b48d3b734479a59991e2e5deeff7c418d1e5eb23` and head `36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48571001276), run:

```sh
git worktree add --detach ../test-head 36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e
python3 experiment.py experiment.json ../test-head 36dd7e24e10d8e993467e3b6f8377d8cd4fcc82e 7766cd5ed6bcafd685af64620a892609f0155baf21d627a464ad88321c601da3 head.json
git worktree add --detach ../test-base b48d3b734479a59991e2e5deeff7c418d1e5eb23
python3 experiment.py experiment.json ../test-base b48d3b734479a59991e2e5deeff7c418d1e5eb23 7766cd5ed6bcafd685af64620a892609f0155baf21d627a464ad88321c601da3 base.json
```
