# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `ecee73ebdbd1a272697068ae311189ab5610d907`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47386495647), run:

```sh
git worktree add --detach ../test-head ecee73ebdbd1a272697068ae311189ab5610d907
python3 experiment.py experiment.json ../test-head ecee73ebdbd1a272697068ae311189ab5610d907 1863f6d521d80e99a88fb08bb4fdaf10caf7d251d04524c5cf235e77ed75ba66 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 1863f6d521d80e99a88fb08bb4fdaf10caf7d251d04524c5cf235e77ed75ba66 base.json
```
