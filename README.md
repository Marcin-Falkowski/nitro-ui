# Reproduce the review experiment

The reviewer ran the same files and commands against base `56a021324c33fef2379b677c23e61e83acf760aa` and head `c66ef2883bf327a341d74ac0e4e08a498f1fdc59`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47544678687), run:

```sh
git worktree add --detach ../test-head c66ef2883bf327a341d74ac0e4e08a498f1fdc59
python3 experiment.py experiment.json ../test-head c66ef2883bf327a341d74ac0e4e08a498f1fdc59 3d72f787941b6ae6479a572bbe2e4b9164522b92b0c78330167653de832a56cc head.json
git worktree add --detach ../test-base 56a021324c33fef2379b677c23e61e83acf760aa
python3 experiment.py experiment.json ../test-base 56a021324c33fef2379b677c23e61e83acf760aa 3d72f787941b6ae6479a572bbe2e4b9164522b92b0c78330167653de832a56cc base.json
```
