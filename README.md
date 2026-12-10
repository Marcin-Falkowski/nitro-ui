# Reproduce the review experiment

The reviewer ran the same files and commands against base `c2362b18d2ed5740c5b4ef3551bc0f104878bde1` and head `ef7f351c2ebde123dfa717a4c986c57b5955bda8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48647016373), run:

```sh
git worktree add --detach ../test-head ef7f351c2ebde123dfa717a4c986c57b5955bda8
python3 experiment.py experiment.json ../test-head ef7f351c2ebde123dfa717a4c986c57b5955bda8 1d2e60e91a4a2f930e30c6204bad27bbc9227b288990920a57dae65e8c72f1ab head.json
git worktree add --detach ../test-base c2362b18d2ed5740c5b4ef3551bc0f104878bde1
python3 experiment.py experiment.json ../test-base c2362b18d2ed5740c5b4ef3551bc0f104878bde1 1d2e60e91a4a2f930e30c6204bad27bbc9227b288990920a57dae65e8c72f1ab base.json
```
