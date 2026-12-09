# Reproduce the review experiment

The reviewer ran the same files and commands against base `ad1c6b445da6442f59c1faa80c8ce619cbc23bbc` and head `966c51c5ab7a263bbbfc60b84b4e478da6b91ac7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48325679938), run:

```sh
git worktree add --detach ../test-head 966c51c5ab7a263bbbfc60b84b4e478da6b91ac7
python3 experiment.py experiment.json ../test-head 966c51c5ab7a263bbbfc60b84b4e478da6b91ac7 9aac4d927993fa4d5ce12723833f16d1af1e42a2e3020208a5174598a4368774 head.json
git worktree add --detach ../test-base ad1c6b445da6442f59c1faa80c8ce619cbc23bbc
python3 experiment.py experiment.json ../test-base ad1c6b445da6442f59c1faa80c8ce619cbc23bbc 9aac4d927993fa4d5ce12723833f16d1af1e42a2e3020208a5174598a4368774 base.json
```
