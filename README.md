# Text input focus on Android 15

Two fresh API 35 devices ran the same instrumented example, built by [GitHub Actions](https://github.com/margelo/nitro-ui/actions/runs/47176276777). The app opened the input screen, requested and cancelled focus before attachment, reused a detached input, and attempted focus from a covered screen.

| Check | Base `f2489d644a1f` | PR `f7b494435f4b` |
| --- | --- | --- |
| Autofocus on screen push | Unfocused, keyboard hidden | Focused, keyboard visible |
| Immediate focus before attachment | Returned true, keyboard hidden | Returned true, keyboard visible |
| Blur before attachment | Unfocused, keyboard hidden | Unfocused, keyboard hidden |
| Focus on reused input | Returned true and focused after reattachment | Returned false and stayed unfocused |
| Focus on covered input | Returned true, focused on return | Returned false and stayed unfocused on return |

[Base recording](base.mp4) · [Head recording](head.mp4) · [Base screenshot](base.png) · [Head screenshot](head.png) · [Base measurements](base.json) · [Head measurements](head.json)

To repeat the check, copy [FocusProbe.tsx](FocusProbe.tsx) to `apps/example/src/App.tsx` in a disposable checkout of either revision. From `apps/example`, build the release example with `bun run nitro-ui android --release --build-only`. Install the APK on a fresh Android 15 device and launch `com.margelo.nitroui.example/.MainActivity`. The app runs the sequence on its own. Its `NITRO_RUNTIME` log events record each return value, focus state and keyboard inset.
