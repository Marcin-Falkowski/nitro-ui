# Reproduce the review experiment

The reviewer ran the same files and commands against base `c0ee3ac98350d8d007426c0a1ac3453f8c4b6389` and head `280c12a7c879be410eea98c393aa53748fbcfb12`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47398327667), run:

```sh
git worktree add --detach ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12
python3 experiment.py experiment.json ../test-head 280c12a7c879be410eea98c393aa53748fbcfb12 536debb296674b6df47b871d96efaf5e4fe2c0e1d52186bf370d72e6ba7e3611 head.json
git worktree add --detach ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389
python3 experiment.py experiment.json ../test-base c0ee3ac98350d8d007426c0a1ac3453f8c4b6389 536debb296674b6df47b871d96efaf5e4fe2c0e1d52186bf370d72e6ba7e3611 base.json
```
