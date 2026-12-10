# Reproduce the review experiment

The reviewer ran the same files and commands against base `c756c9c25acf208ee74dad40deed4c78c0d032d1` and head `971026208184fab5ecbae088290abbc36744d274`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48532773247), run:

```sh
git worktree add --detach ../test-head 971026208184fab5ecbae088290abbc36744d274
python3 experiment.py experiment.json ../test-head 971026208184fab5ecbae088290abbc36744d274 cf987b3f0dc48423d09217226794ebc110c833f80c4694da745f2dddef67c060 head.json
git worktree add --detach ../test-base c756c9c25acf208ee74dad40deed4c78c0d032d1
python3 experiment.py experiment.json ../test-base c756c9c25acf208ee74dad40deed4c78c0d032d1 cf987b3f0dc48423d09217226794ebc110c833f80c4694da745f2dddef67c060 base.json
```
