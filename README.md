# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `260841f0e22549669125166bcc693ed57b5b78f6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47383545571), run:

```sh
git worktree add --detach ../test-head 260841f0e22549669125166bcc693ed57b5b78f6
python3 experiment.py experiment.json ../test-head 260841f0e22549669125166bcc693ed57b5b78f6 a881df8495e23d29b153e23aa08908d4051d6b864cce1cc17e230edaae6053f7 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 a881df8495e23d29b153e23aa08908d4051d6b864cce1cc17e230edaae6053f7 base.json
```
