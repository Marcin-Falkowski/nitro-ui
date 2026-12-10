# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `1803eaea6560af77b253d9d8dbc3e76851068194`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48506181138), run:

```sh
git worktree add --detach ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194
python3 experiment.py experiment.json ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194 c033ea9fbf47f036efcf4cad5ac0a229df7c73e8fc545c68b3351604c1afbb4a head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 c033ea9fbf47f036efcf4cad5ac0a229df7c73e8fc545c68b3351604c1afbb4a base.json
```
