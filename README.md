# Reproduce the review experiment

The reviewer ran the same files and commands against base `b50845406229998cdb1cae68991ef9247d8e2375` and head `682a0c55fee87079083085716cb77e6f9202c2cd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48584492761), run:

```sh
git worktree add --detach ../test-head 682a0c55fee87079083085716cb77e6f9202c2cd
python3 experiment.py experiment.json ../test-head 682a0c55fee87079083085716cb77e6f9202c2cd 8f073bef1590cd274fd3323019ef87fda1806d3a2faa282c07ab1ac1ec45e00b head.json
git worktree add --detach ../test-base b50845406229998cdb1cae68991ef9247d8e2375
python3 experiment.py experiment.json ../test-base b50845406229998cdb1cae68991ef9247d8e2375 8f073bef1590cd274fd3323019ef87fda1806d3a2faa282c07ab1ac1ec45e00b base.json
```
