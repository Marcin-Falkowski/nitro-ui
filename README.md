# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `d708addba33e9a8e0d2b3ac2671526b19e9b605f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47783889840), run:

```sh
git worktree add --detach ../test-head d708addba33e9a8e0d2b3ac2671526b19e9b605f
python3 experiment.py experiment.json ../test-head d708addba33e9a8e0d2b3ac2671526b19e9b605f de1b38293d93dc896a9c33b6a904de6f805f0c44356abd080a55f5ac894a57ca head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 de1b38293d93dc896a9c33b6a904de6f805f0c44356abd080a55f5ac894a57ca base.json
```
