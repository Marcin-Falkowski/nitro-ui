# Reproduce the review experiment

The reviewer ran the same files and commands against base `c2362b18d2ed5740c5b4ef3551bc0f104878bde1` and head `ef7f351c2ebde123dfa717a4c986c57b5955bda8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48649900711), run:

```sh
git worktree add --detach ../test-head ef7f351c2ebde123dfa717a4c986c57b5955bda8
python3 experiment.py experiment.json ../test-head ef7f351c2ebde123dfa717a4c986c57b5955bda8 a02c766138e748b6eb7f4a8691246d7330e0290916b6cdb4c39ebe093b29812d head.json
git worktree add --detach ../test-base c2362b18d2ed5740c5b4ef3551bc0f104878bde1
python3 experiment.py experiment.json ../test-base c2362b18d2ed5740c5b4ef3551bc0f104878bde1 a02c766138e748b6eb7f4a8691246d7330e0290916b6cdb4c39ebe093b29812d base.json
```
