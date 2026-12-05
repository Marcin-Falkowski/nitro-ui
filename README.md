# Reproduce the review experiment

The reviewer ran the same files and commands against base `a04405a398e6cd3c50d7062e29518968308ab0c1` and head `247cb73e2c7266acaab18acf25af73b9d59fd460`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502937132), run:

```sh
git worktree add --detach ../test-head 247cb73e2c7266acaab18acf25af73b9d59fd460
python3 experiment.py experiment.json ../test-head 247cb73e2c7266acaab18acf25af73b9d59fd460 9aaebfc2c32791cc63293eae8d068deb178c3bc517228b60e8015014b434473f head.json
git worktree add --detach ../test-base a04405a398e6cd3c50d7062e29518968308ab0c1
python3 experiment.py experiment.json ../test-base a04405a398e6cd3c50d7062e29518968308ab0c1 9aaebfc2c32791cc63293eae8d068deb178c3bc517228b60e8015014b434473f base.json
```
