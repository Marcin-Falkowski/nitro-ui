# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `981c77999f6d35cabf387a2592ef344fa8251fcc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47379819679), run:

```sh
git worktree add --detach ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc
python3 experiment.py experiment.json ../test-head 981c77999f6d35cabf387a2592ef344fa8251fcc d8c9797dd6be7115cec8d5a73de2c8fb9198b7934e8b536b21ca1e2fb8f7a3fe head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 d8c9797dd6be7115cec8d5a73de2c8fb9198b7934e8b536b21ca1e2fb8f7a3fe base.json
```
