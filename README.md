# Reproduce the review experiment

The reviewer ran the same files and commands against base `d0b3620bc4d4b3411027d364e30094d5c8127fe4` and head `449f480ea864ef9172c8b3c169db8278b1aff7f7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48493470295), run:

```sh
git worktree add --detach ../test-head 449f480ea864ef9172c8b3c169db8278b1aff7f7
python3 experiment.py experiment.json ../test-head 449f480ea864ef9172c8b3c169db8278b1aff7f7 3a1b48409e528ae94f87fdf7c988334cfbfcff7512c312e2003a68a7cf1d2878 head.json
git worktree add --detach ../test-base d0b3620bc4d4b3411027d364e30094d5c8127fe4
python3 experiment.py experiment.json ../test-base d0b3620bc4d4b3411027d364e30094d5c8127fe4 3a1b48409e528ae94f87fdf7c988334cfbfcff7512c312e2003a68a7cf1d2878 base.json
```
