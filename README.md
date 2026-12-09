# Reproduce the review experiment

The reviewer ran the same files and commands against base `407573d16487858fc9042be7a417fdebc73560cd` and head `49a90510c56b34005c5cb48f558982cedd039546`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48422708500), run:

```sh
git worktree add --detach ../test-head 49a90510c56b34005c5cb48f558982cedd039546
python3 experiment.py experiment.json ../test-head 49a90510c56b34005c5cb48f558982cedd039546 9fe674c9002c5f5e7195dfc053b9db92be2881ea5e6678572e5755eca3842f8b head.json
git worktree add --detach ../test-base 407573d16487858fc9042be7a417fdebc73560cd
python3 experiment.py experiment.json ../test-base 407573d16487858fc9042be7a417fdebc73560cd 9fe674c9002c5f5e7195dfc053b9db92be2881ea5e6678572e5755eca3842f8b base.json
```
