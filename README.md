# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c` and head `210dd5f675b92e42551d697703435e68b984a578`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47400384547), run:

```sh
git worktree add --detach ../test-head 210dd5f675b92e42551d697703435e68b984a578
python3 experiment.py experiment.json ../test-head 210dd5f675b92e42551d697703435e68b984a578 9425510b20bd8cac668dd4abab491ac850dba77b9f111edd2a4e57ea808d13b0 head.json
git worktree add --detach ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c
python3 experiment.py experiment.json ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c 9425510b20bd8cac668dd4abab491ac850dba77b9f111edd2a4e57ea808d13b0 base.json
```
