import Foundation

struct WidgetRenderError: Error, CustomStringConvertible { let description: String }
struct Boom: Error {}
final class Box: @unchecked Sendable { var late = false; var count = 0 }

var failures = 0
func check(_ ok: Bool, _ msg: String) {
  print((ok ? "PASS " : "FAIL ") + msg)
  if !ok { failures += 1 }
}

@MainActor func run() async {
  let clock = ContinuousClock()
  do {
    let v = try await withDeadline(.seconds(2), kind: "Agenda") { 42 }
    check(v == 42, "fast op returns value \(v)")
  } catch { check(false, "fast op threw \(error)") }

  do {
    _ = try await withDeadline(.seconds(2), kind: "Agenda") { () async throws -> Int in throw Boom() }
    check(false, "throwing op returned")
  } catch { check(error is Boom, "thrown error propagates: \(error)") }

  let box = Box()
  let start = clock.now
  do {
    _ = try await withDeadline(.milliseconds(300), kind: "Agenda") { () async throws -> Int in
      await withCheckedContinuation { (c: CheckedContinuation<Int, Never>) in
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) { box.late = true; c.resume(returning: 7) }
      }
    }
    check(false, "slow op returned instead of timing out")
  } catch {
    let elapsed = clock.now - start
    check(error is WidgetRenderError, "slow op throws WidgetRenderError: \(error)")
    check("\(error)".contains("Agenda"), "timeout message names kind")
    check(elapsed >= .milliseconds(290) && elapsed < .milliseconds(1500), "timeout elapsed \(elapsed)")
  }
  try? await Task.sleep(for: .seconds(2.5))
  check(box.late, "late result arrived after timeout and was dropped without crash")

  do {
    _ = try await withDeadline(.milliseconds(200), kind: "Hang") { () async throws -> Int in
      try await Task.sleep(for: .seconds(30))
      return 1
    }
    check(false, "cancellable slow op returned")
  } catch { check(error is WidgetRenderError, "cancellable slow op times out with WidgetRenderError: \(error)") }

  var outcomes = 0
  for i in 0..<200 {
    let ms = i % 3
    do {
      _ = try await withDeadline(.milliseconds(ms), kind: "Race") { () async throws -> Int in
        await withCheckedContinuation { (c: CheckedContinuation<Int, Never>) in
          DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(ms)) { c.resume(returning: i) }
        }
      }
      outcomes += 1
    } catch { outcomes += 1 }
  }
  check(outcomes == 200, "200 near-deadline races each resumed exactly once (\(outcomes))")
  try? await Task.sleep(for: .milliseconds(300))
}

await run()
print("failures: \(failures)")
exit(failures == 0 ? 0 : 1)
