# Reproduce the review experiment

The reviewer ran the same files and commands against base `f8e201669f17fab669517702bc358b95ba31ed91` and head `565a4463dab780dffb97e3753e220f49e2bf495c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47514081612), run:

```sh
git worktree add --detach ../test-head 565a4463dab780dffb97e3753e220f49e2bf495c
python3 experiment.py experiment.json ../test-head 565a4463dab780dffb97e3753e220f49e2bf495c 104e363e96410d0cc6c30eaab23f33fd823ec75c74c7d507953cbd87423ae060 head.json
git worktree add --detach ../test-base f8e201669f17fab669517702bc358b95ba31ed91
python3 experiment.py experiment.json ../test-base f8e201669f17fab669517702bc358b95ba31ed91 104e363e96410d0cc6c30eaab23f33fd823ec75c74c7d507953cbd87423ae060 base.json
```
