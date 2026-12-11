# Reproduce the review experiment

The reviewer ran the same files and commands against base `ec0a9ef0e76edfb606914c676c0e1e1e40101a1b` and head `5448dc2e1ec8939806eeded535e70fd5b76946b7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48759711341), run:

```sh
git worktree add --detach ../test-head 5448dc2e1ec8939806eeded535e70fd5b76946b7
python3 experiment.py experiment.json ../test-head 5448dc2e1ec8939806eeded535e70fd5b76946b7 82e6d84a418ecab627388f9e2cbfb28e82d08fbb27d0bc4a9d5584a66bcb64f3 head.json
git worktree add --detach ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b
python3 experiment.py experiment.json ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b 82e6d84a418ecab627388f9e2cbfb28e82d08fbb27d0bc4a9d5584a66bcb64f3 base.json
```
