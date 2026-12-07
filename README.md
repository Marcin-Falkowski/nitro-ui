# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `c2f4ed49188161969cb8008c89e50d5ddfce726a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47774643019), run:

```sh
git worktree add --detach ../test-head c2f4ed49188161969cb8008c89e50d5ddfce726a
python3 experiment.py experiment.json ../test-head c2f4ed49188161969cb8008c89e50d5ddfce726a 62ab0179b878544b9967859b9a44157e8a34ab2163f47157890b93f6c1171786 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 62ab0179b878544b9967859b9a44157e8a34ab2163f47157890b93f6c1171786 base.json
```
