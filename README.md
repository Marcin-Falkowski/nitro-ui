# Reproduce the review experiment

The reviewer ran the same files and commands against base `c0ee3ac98350d8d007426c0a1ac3453f8c4b6389` and head `280c12a7c879be410eea98c393aa53748fbcfb12`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47387525631), run:

```sh
git worktree add --detach ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12
python3 experiment.py experiment.json ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12 3e3e94f38fbdcf3b989deab3576c0d95091b7ddc8997f6ba3adb6fcd0e6e9675 head.json
git worktree add --detach ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389
python3 experiment.py experiment.json ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389 3e3e94f38fbdcf3b989deab3576c0d95091b7ddc8997f6ba3adb6fcd0e6e9675 base.json
```
