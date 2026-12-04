# Reproduce the review experiment

The reviewer ran the same files and commands against base `4fb4560083a64bc5698ce9edf85e17956a9a331c` and head `2b46fdee1fb49ec3e118bb2f89f71b0216acd518`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47348824308), run:

```sh
git worktree add --detach ../test-head 2b46fdee1fb49ec3e118bb2f89f71b0216acd518
python3 experiment.py experiment.json ../test-head 2b46fdee1fb49ec3e118bb2f89f71b0216acd518 fb336a35a11a42fc414f38547fa1c1c97825a88bc9a2228717e2e01e306e3bc7 head.json
git worktree add --detach ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c
python3 experiment.py experiment.json ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c fb336a35a11a42fc414f38547fa1c1c97825a88bc9a2228717e2e01e306e3bc7 base.json
```
