# Text input focus on iOS 26.5

The same release example ran on fresh iPhone 17 Pro simulators. The PR head passed all 15 checks. Six failed on base.

| Check | Base `f2489d644a1f` | PR `f7b494435f4b` |
| --- | --- | --- |
| Autofocus on screen push | Unfocused, keyboard inset 0 | Focused, keyboard inset 301 |
| Focus before first attachment | Returned false, later focused with keyboard visible | Returned true, then focused with keyboard visible |
| Focus followed by blur before attachment | Focus returned false, blur returned true, stayed unfocused | Both returned true, stayed unfocused |
| Reused, detached input | Returned false, focused after reattachment | Returned false, stayed unfocused |
| Input behind another screen | Returned false, unfocused while covered, focused on return | Returned false, unfocused while covered and on return |

[Base measurements](base.json) · [Head measurements](head.json) · [Base test run](https://github.com/margelo/nitro-ui/actions/runs/47205750251) · [Head test run](https://github.com/margelo/nitro-ui/actions/runs/47186691474)

The [base clip](base.mp4) shows the screen opening without the keyboard. The [head clip](head.mp4) shows immediate focus, the keyboard, blur and navigation. The [base screenshot](base-autofocus.png) shows autofocus on push and the [head screenshot](head-keyboard.png) shows immediate focus. The base clip comes from the [first base run](https://github.com/margelo/nitro-ui/actions/runs/47199558902). Both base runs used the same build.

To reproduce, copy [FocusProbe.tsx](FocusProbe.tsx) to `apps/example/src/App.tsx` in a disposable checkout of either revision. From `apps/example`, run `bun run nitro-ui ios --device <simulator-udid> --release` with the software keyboard enabled. The example runs the sequence on its own and reports focus, return values and keyboard insets under `NITRO_RUNTIME`.
