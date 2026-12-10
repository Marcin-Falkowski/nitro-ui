# Reproduce the review experiment

The reviewer ran the same files and commands against base `64e8c8c34ee784394463a20038db462b8fd5b854` and head `8b8641a739a95657fe4ba8263dea910880eb271b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48524345234), run:

```sh
git worktree add --detach ../test-head 8b8641a739a95657fe4ba8263dea910880eb271b
python3 experiment.py experiment.json ../test-head 8b8641a739a95657fe4ba8263dea910880eb271b a4acf739863e0433e652c9fcecc533fd2db5ea36424ae18ca735b03135085a83 head.json
git worktree add --detach ../test-base 64e8c8c34ee784394463a20038db462b8fd5b854
python3 experiment.py experiment.json ../test-base 64e8c8c34ee784394463a20038db462b8fd5b854 a4acf739863e0433e652c9fcecc533fd2db5ea36424ae18ca735b03135085a83 base.json
```
