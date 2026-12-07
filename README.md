# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `728f32576ebe8672ff50cc68ae89f77d703d9193`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47779751421), run:

```sh
git worktree add --detach ../test-head 728f32576ebe8672ff50cc68ae89f77d703d9193
python3 experiment.py experiment.json ../test-head 728f32576ebe8672ff50cc68ae89f77d703d9193 5eef2dd8404dfe3675c894a43343cff0385b7265ffb49c32f6dde1fd3a2f6574 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 5eef2dd8404dfe3675c894a43343cff0385b7265ffb49c32f6dde1fd3a2f6574 base.json
```
