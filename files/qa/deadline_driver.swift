// Driver appended after the verbatim withDeadline/DeadlineState/WidgetRenderError source.
final class Flags: @unchecked Sendable { var late = false }

func uncancellableSleep(_ seconds: Double) async {
  await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
    DispatchQueue.global().asyncAfter(deadline: .now() + seconds) { c.resume() }
  }
}

struct OpError: Error { let tag: String }

@main
struct DeadlineHarness {
  @MainActor static var failures = 0

  @MainActor static func check(_ cond: Bool, _ name: String, _ detail: String = "") {
    print((cond ? "PASS " : "FAIL ") + name + (detail.isEmpty ? "" : " | " + detail))
    if !cond { failures += 1 }
  }

  @MainActor static func main() async {
    let clock = ContinuousClock()

    // 1. Fast operation returns its value.
    do {
      let start = clock.now
      let v = try await withDeadline(.seconds(2), kind: "Agenda") { await uncancellableSleep(0.05); return 42 }
      let el = clock.now - start
      check(v == 42 && el < .milliseconds(1000), "fast op returns value before deadline", "value \(v) elapsed \(el)")
    } catch {
      check(false, "fast op returns value before deadline", "threw \(error)")
    }

    // 2. Slow, uncancellable operation times out; late result is dropped without double resume.
    let flags = Flags()
    do {
      let start = clock.now
      let v = try await withDeadline(.milliseconds(300), kind: "Agenda") { await uncancellableSleep(1.5); flags.late = true; return 7 }
      check(false, "slow op times out", "returned \(v)")
    } catch let e as WidgetRenderError {
      check(true, "slow op times out with WidgetRenderError")
      check(e.description.contains("Agenda") && e.description.contains("didn't finish"), "timeout error names kind", e.description)
    } catch {
      check(false, "slow op times out with WidgetRenderError", "threw \(type(of: error)) \(error)")
    }
    do {
      let start = clock.now
      _ = try? await withDeadline(.milliseconds(300), kind: "Agenda") { await uncancellableSleep(1.0); return 1 }
      let el = clock.now - start
      check(el >= .milliseconds(250) && el < .milliseconds(900), "timeout fires near the deadline, not when op ends", "elapsed \(el)")
    }
    try? await Task.sleep(for: .milliseconds(1800))
    check(flags.late, "late op finished after timeout without crashing (result dropped)")

    // 3. Operation error propagates.
    do {
      _ = try await withDeadline(.seconds(2), kind: "Agenda") { () async throws -> Int in throw OpError(tag: "boom") }
      check(false, "operation error propagates", "no throw")
    } catch let e as OpError {
      check(e.tag == "boom", "operation error propagates")
    } catch {
      check(false, "operation error propagates", "threw \(type(of: error)) \(error)")
    }

    // 4. Cooperatively cancellable op: caller sees the timeout error, not CancellationError.
    do {
      _ = try await withDeadline(.milliseconds(200), kind: "Agenda") { try await Task.sleep(for: .seconds(5)); return 1 }
      check(false, "cancellable op reports timeout", "no throw")
    } catch is WidgetRenderError {
      check(true, "cancellable op reports timeout, not CancellationError")
    } catch {
      check(false, "cancellable op reports timeout, not CancellationError", "threw \(type(of: error)) \(error)")
    }

    // 5. Race stress: op duration around the deadline, each call settles exactly once.
    var values = 0, timeouts = 0, others = 0
    await withTaskGroup(of: Int.self) { group in
      for i in 0..<200 {
        group.addTask { @MainActor in
          do {
            _ = try await withDeadline(.milliseconds(20), kind: "K\(i)") { await uncancellableSleep(Double(i % 40) / 1000.0); return i }
            return 0
          } catch is WidgetRenderError { return 1 } catch { return 2 }
        }
      }
      for await r in group { if r == 0 { values += 1 } else if r == 1 { timeouts += 1 } else { others += 1 } }
    }
    check(values + timeouts == 200 && others == 0, "200 racing calls settle exactly once", "values \(values) timeouts \(timeouts) others \(others)")
    try? await Task.sleep(for: .milliseconds(200))

    print("failures=\(failures)")
    exit(failures == 0 ? 0 : 1)
  }
}
