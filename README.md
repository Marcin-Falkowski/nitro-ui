# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `c4f79b61d1f75cc8a35ae2bc8347fb26567fe4d6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47556926933), run:

```sh
git worktree add --detach ../test-head c4f79b61d1f75cc8a35ae2bc8347fb26567fe4d6
python3 experiment.py experiment.json ../test-head c4f79b61d1f75cc8a35ae2bc8347fb26567fe4d6 a619da7b8d10a1766182c6e0a6ad87206510ee477ef79879814795afdef2984d head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 a619da7b8d10a1766182c6e0a6ad87206510ee477ef79879814795afdef2984d base.json
```
