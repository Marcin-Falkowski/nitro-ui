# Reproduce the review experiment

The reviewer ran the same files and commands against base `78666639ae34ed0ed270d420a405ed40439ae409` and head `790975822ecbd7593ab5e619ea0ff52337304030`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47536934838), run:

```sh
git worktree add --detach ../test-head 790975822ecbd7593ab5e619ea0ff52337304030
python3 experiment.py experiment.json ../test-head 790975822ecbd7593ab5e619ea0ff52337304030 7d0fe356081d1e45f2c7f638e05a81033124a6f84097db2d009b68743d56ea12 head.json
git worktree add --detach ../test-base 78666639ae34ed0ed270d420a405ed40439ae409
python3 experiment.py experiment.json ../test-base 78666639ae34ed0ed270d420a405ed40439ae409 7d0fe356081d1e45f2c7f638e05a81033124a6f84097db2d009b68743d56ea12 base.json
```
