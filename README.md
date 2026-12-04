# Reproduce the review experiment

The reviewer ran the same files and commands against base `c0ee3ac98350d8d007426c0a1ac3453f8c4b6389` and head `280c12a7c879be410eea98c393aa53748fbcfb12`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47400324680), run:

```sh
git worktree add --detach ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12
python3 experiment.py experiment.json ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12 8f65efdd0fbf2f3ed145f5f4b5508cd13f7d4fe0d4932bd06ac99429fce66e4c head.json
git worktree add --detach ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389
python3 experiment.py experiment.json ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389 8f65efdd0fbf2f3ed145f5f4b5508cd13f7d4fe0d4932bd06ac99429fce66e4c base.json
```
