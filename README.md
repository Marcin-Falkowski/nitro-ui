# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `d8ba7ce7bbf3cc90569f990e89a119062e90e571`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48313841762), run:

```sh
git worktree add --detach ../test-head d8ba7ce7bbf3cc90569f990e89a119062e90e571
python3 experiment.py experiment.json ../test-head d8ba7ce7bbf3cc90569f990e89a119062e90e571 afc49964cf599cb112c2f18bffa238a437b58bf05d783d4359504c4d0eab9077 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc afc49964cf599cb112c2f18bffa238a437b58bf05d783d4359504c4d0eab9077 base.json
```
