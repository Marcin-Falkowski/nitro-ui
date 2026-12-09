# Reproduce the review experiment

The reviewer ran the same files and commands against base `407573d16487858fc9042be7a417fdebc73560cd` and head `49a90510c56b34005c5cb48f558982cedd039546`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48416102339), run:

```sh
git worktree add --detach ../test-head 49a90510c56b34005c5cb48f558982cedd039546
python3 experiment.py experiment.json ../test-head 49a90510c56b34005c5cb48f558982cedd039546 0f5aa4b7c1828b740b4e6cebb6d111682cd2c29a13e6f8c877f061bff2b32261 head.json
git worktree add --detach ../test-base 407573d16487858fc9042be7a417fdebc73560cd
python3 experiment.py experiment.json ../test-base 407573d16487858fc9042be7a417fdebc73560cd 0f5aa4b7c1828b740b4e6cebb6d111682cd2c29a13e6f8c877f061bff2b32261 base.json
```
