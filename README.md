# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `9cbf4830487b6796b7856aa977d760b64a4b3951`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47552893632), run:

```sh
git worktree add --detach ../test-head 9cbf4830487b6796b7856aa977d760b64a4b3951
python3 experiment.py experiment.json ../test-head 9cbf4830487b6796b7856aa977d760b64a4b3951 a7d86418775ed57c56fcc103ab3a5e244165a596ade37c366d97d52ab4b45210 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 a7d86418775ed57c56fcc103ab3a5e244165a596ade37c366d97d52ab4b45210 base.json
```
