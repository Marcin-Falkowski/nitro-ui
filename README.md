# Reproduce the review experiment

The reviewer ran the same files and commands against base `f8f19610bc4e38591635380f27321eea481dda7b` and head `9a9cb349a097b3506da05fc4a02fe5164b88de43`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47792785236), run:

```sh
git worktree add --detach ../test-head 9a9cb349a097b3506da05fc4a02fe5164b88de43
python3 experiment.py experiment.json ../test-head 9a9cb349a097b3506da05fc4a02fe5164b88de43 bcacd0a3f036f018f5eeebbc3a642597c690f19f7985dff2038ba9bbe89c6a54 head.json
git worktree add --detach ../test-base f8f19610bc4e38591635380f27321eea481dda7b
python3 experiment.py experiment.json ../test-base f8f19610bc4e38591635380f27321eea481dda7b bcacd0a3f036f018f5eeebbc3a642597c690f19f7985dff2038ba9bbe89c6a54 base.json
```
