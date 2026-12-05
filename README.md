# Reproduce the review experiment

The reviewer ran the same files and commands against base `78666639ae34ed0ed270d420a405ed40439ae409` and head `60fb6fdbfd33d9bb60d557696424bf8031d6de6d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47548570882), run:

```sh
git worktree add --detach ../test-head 60fb6fdbfd33d9bb60d557696424bf8031d6de6d
python3 experiment.py experiment.json ../test-head 60fb6fdbfd33d9bb60d557696424bf8031d6de6d b178a4f9836541f0b272be798570ec29247fce3ba3c9871ce07b38f373523822 head.json
git worktree add --detach ../test-base 78666639ae34ed0ed270d420a405ed40439ae409
python3 experiment.py experiment.json ../test-base 78666639ae34ed0ed270d420a405ed40439ae409 b178a4f9836541f0b272be798570ec29247fce3ba3c9871ce07b38f373523822 base.json
```
