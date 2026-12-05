# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `a2f22f261377c426fca4592a5fec6ae7c0ba416b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47556282597), run:

```sh
git worktree add --detach ../test-head a2f22f261377c426fca4592a5fec6ae7c0ba416b
python3 experiment.py experiment.json ../test-head a2f22f261377c426fca4592a5fec6ae7c0ba416b 8864f9a55dd06bd248eb2fe3f2f7e72698c2761794b1c2eb3bdd9a9f226f0336 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 8864f9a55dd06bd248eb2fe3f2f7e72698c2761794b1c2eb3bdd9a9f226f0336 base.json
```
