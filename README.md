# Reproduce the review experiment

The reviewer ran the same files and commands against base `ec0a9ef0e76edfb606914c676c0e1e1e40101a1b` and head `521fa990cdff7c7fc9790c8aea20ca3f5b9feaff`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48775646596), run:

```sh
git worktree add --detach ../test-head 521fa990cdff7c7fc9790c8aea20ca3f5b9feaff
python3 experiment.py experiment.json ../test-head 521fa990cdff7c7fc9790c8aea20ca3f5b9feaff d1ff3d645bedc6432982128a52e913e6d27097aeb66f8e921fc214defb71f946 head.json
git worktree add --detach ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b
python3 experiment.py experiment.json ../test-base ec0a9ef0e76edfb606914c676c0e1e1e40101a1b d1ff3d645bedc6432982128a52e913e6d27097aeb66f8e921fc214defb71f946 base.json
```
