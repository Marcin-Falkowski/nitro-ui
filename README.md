# Reproduce the review experiment

The reviewer ran the same files and commands against base `c5d639b10f81fde4786bd0757405a2f360b324de` and head `9b72de2b5163fd703dec1260143a26d465fa2911`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47540719374), run:

```sh
git worktree add --detach ../test-head 9b72de2b5163fd703dec1260143a26d465fa2911
python3 experiment.py experiment.json ../test-head 9b72de2b5163fd703dec1260143a26d465fa2911 f8e47935157559353dfc901aebe9c78d6afcd89da61b2b7dd4db3a62766c9cd2 head.json
git worktree add --detach ../test-base c5d639b10f81fde4786bd0757405a2f360b324de
python3 experiment.py experiment.json ../test-base c5d639b10f81fde4786bd0757405a2f360b324de f8e47935157559353dfc901aebe9c78d6afcd89da61b2b7dd4db3a62766c9cd2 base.json
```
