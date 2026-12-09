# Reproduce the review experiment

The reviewer ran the same files and commands against base `407573d16487858fc9042be7a417fdebc73560cd` and head `49a90510c56b34005c5cb48f558982cedd039546`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48423895416), run:

```sh
git worktree add --detach ../test-head 49a90510c56b34005c5cb48f558982cedd039546
python3 experiment.py experiment.json ../test-head 49a90510c56b34005c5cb48f558982cedd039546 ea3a53bcfad3976446b5451e9482ff94786325a5110deb824e7fb90754a6f540 head.json
git worktree add --detach ../test-base 407573d16487858fc9042be7a417fdebc73560cd
python3 experiment.py experiment.json ../test-base 407573d16487858fc9042be7a417fdebc73560cd ea3a53bcfad3976446b5451e9482ff94786325a5110deb824e7fb90754a6f540 base.json
```
