# Reproduce the review experiment

The reviewer ran the same files and commands against base `0dffd83cab229d7e0613295a7b83bfa8a55cf63e` and head `4debb906ecdea4103df1b77ada9e3be2fb7f902c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47366392323), run:

```sh
git worktree add --detach ../test-head 4debb906ecdea4103df1b77ada9e3be2fb7f902c
python3 experiment.py experiment.json ../test-head 4debb906ecdea4103df1b77ada9e3be2fb7f902c 95862755d547dd6875646878fb2485b3adc215d0c7918af0ffa5586393990326 head.json
git worktree add --detach ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e
python3 experiment.py experiment.json ../test-base 0dffd83cab229d7e0613295a7b83bfa8a55cf63e 95862755d547dd6875646878fb2485b3adc215d0c7918af0ffa5586393990326 base.json
```
