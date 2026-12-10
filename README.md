# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `1803eaea6560af77b253d9d8dbc3e76851068194`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48502946983), run:

```sh
git worktree add --detach ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194
python3 experiment.py experiment.json ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194 580de02f8a49ce75b87b80dfb85c8278f0afd892a8d652d28122c45207e132b2 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 580de02f8a49ce75b87b80dfb85c8278f0afd892a8d652d28122c45207e132b2 base.json
```
