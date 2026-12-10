# Reproduce the review experiment

The reviewer ran the same files and commands against base `c756c9c25acf208ee74dad40deed4c78c0d032d1` and head `971026208184fab5ecbae088290abbc36744d274`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48531639695), run:

```sh
git worktree add --detach ../test-head 971026208184fab5ecbae088290abbc36744d274
python3 experiment.py experiment.json ../test-head 971026208184fab5ecbae088290abbc36744d274 c38c612e6e8db58503af9110014f9f7da7912e70139f0840f271ac5b257fb8a6 head.json
git worktree add --detach ../test-base c756c9c25acf208ee74dad40deed4c78c0d032d1
python3 experiment.py experiment.json ../test-base c756c9c25acf208ee74dad40deed4c78c0d032d1 c38c612e6e8db58503af9110014f9f7da7912e70139f0840f271ac5b257fb8a6 base.json
```
