# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `00264dbc3cc0062526c3e51739c2030753bf4beb`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47780044144), run:

```sh
git worktree add --detach ../test-head 00264dbc3cc0062526c3e51739c2030753bf4beb
python3 experiment.py experiment.json ../test-head 00264dbc3cc0062526c3e51739c2030753bf4beb b778b4f7b9aa88d8cc742a881435359dd31b1d5bc3b3e55fcc2fd3c456c5dac2 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 b778b4f7b9aa88d8cc742a881435359dd31b1d5bc3b3e55fcc2fd3c456c5dac2 base.json
```
