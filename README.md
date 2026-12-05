# Reproduce the review experiment

The reviewer ran the same files and commands against base `56a021324c33fef2379b677c23e61e83acf760aa` and head `73d4119822948df166804ae2ef0f60ae8e7e6681`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47545711671), run:

```sh
git worktree add --detach ../test-head 73d4119822948df166804ae2ef0f60ae8e7e6681
python3 experiment.py experiment.json ../test-head 73d4119822948df166804ae2ef0f60ae8e7e6681 16041fbf4e5684f7d28a65f3ec3979fca76ed6537da839a88d93b29b065096b1 head.json
git worktree add --detach ../test-base 56a021324c33fef2379b677c23e61e83acf760aa
python3 experiment.py experiment.json ../test-base 56a021324c33fef2379b677c23e61e83acf760aa 16041fbf4e5684f7d28a65f3ec3979fca76ed6537da839a88d93b29b065096b1 base.json
```
