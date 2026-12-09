# Reproduce the review experiment

The reviewer ran the same files and commands against base `966c51c5ab7a263bbbfc60b84b4e478da6b91ac7` and head `e5523228e9892c9521d7e2a390d3705c16047edf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48316567749), run:

```sh
git worktree add --detach ../test-head e5523228e9892c9521d7e2a390d3705c16047edf
python3 experiment.py experiment.json ../test-head e5523228e9892c9521d7e2a390d3705c16047edf 99895653d989f266deac8caf41c0c7530dd1df867fcbb20a3b3098048f585c76 head.json
git worktree add --detach ../test-base 966c51c5ab7a263bbbfc60b84b4e478da6b91ac7
python3 experiment.py experiment.json ../test-base 966c51c5ab7a263bbbfc60b84b4e478da6b91ac7 99895653d989f266deac8caf41c0c7530dd1df867fcbb20a3b3098048f585c76 base.json
```
