import Foundation

struct WidgetRenderError: Error, CustomStringConvertible { let description: String }
struct Boom: Error {}

final class Results: @unchecked Sendable {
  var failures = 0
  func check(_ ok: Bool, _ name: String) {
    print("\(ok ? "PASS" : "FAIL") \(name)")
    if !ok { failures += 1 }
  }
}

final class Flag: @unchecked Sendable { var value = false; var onMain = false }

func uncancellableWait(_ seconds: Double) async {
  await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
    DispatchQueue.global().asyncAfter(deadline: .now() + seconds) { c.resume() }
  }
}

@main
struct Runner {
  @MainActor
  static func main() async {
    let r = Results()
    let clock = ContinuousClock()

    // 1. Fast operation
    do {
      let flag = Flag()
      let start = clock.now
      let v = try await withDeadline(.seconds(2), kind: "Fast") { () async throws -> Int in
        flag.onMain = pthread_main_np() != 0
        try await Task.sleep(for: .milliseconds(50))
        return 42
      }
      let el = clock.now - start
      r.check(v == 42, "fast operation returns its value (got \(v))")
      r.check(el < .milliseconds(1000), "fast operation does not wait for the deadline (\(el))")
      r.check(flag.onMain, "operation runs on the main thread")
    } catch {
      r.check(false, "fast operation threw \(error)")
    }

    // 2. Uncancellable slow operation (like a JS promise)
    do {
      let flag = Flag()
      let start = clock.now
      do {
        let v = try await withDeadline(.milliseconds(200), kind: "Slow") { () async throws -> Int in
          await uncancellableWait(1.0)
          flag.value = true
          return 7
        }
        r.check(false, "slow operation should time out, returned \(v)")
      } catch let e as WidgetRenderError {
        let el = clock.now - start
        r.check(e.description.contains("Slow") && e.description.contains("didn't finish within"), "timeout error names the kind: \(e.description)")
        r.check(el >= .milliseconds(180) && el < .milliseconds(900), "timeout fires near the deadline (\(el))")
      } catch {
        r.check(false, "slow operation threw unexpected \(error)")
      }
      try? await Task.sleep(for: .milliseconds(1300))
      r.check(flag.value, "late result arrived after the deadline and was dropped without a crash")
    }

    // 3. Operation error propagates; timer must not resume again
    do {
      let start = clock.now
      do {
        _ = try await withDeadline(.milliseconds(300), kind: "Throws") { () async throws -> Int in throw Boom() }
        r.check(false, "throwing operation should throw")
      } catch is Boom {
        r.check(clock.now - start < .milliseconds(250), "operation error propagates immediately")
      } catch {
        r.check(false, "expected Boom, got \(error)")
      }
      try? await Task.sleep(for: .milliseconds(500))
      r.check(true, "timer after an early error did not resume again (no crash)")
    }

    // 4. Cancellation-aware operation times out with the deadline error and is cancelled
    do {
      let flag = Flag()
      do {
        _ = try await withDeadline(.milliseconds(150), kind: "Cancellable") { () async throws -> Int in
          try await Task.sleep(for: .seconds(1))
          flag.value = true
          return 1
        }
        r.check(false, "cancellable operation should time out")
      } catch let e as WidgetRenderError {
        r.check(e.description.contains("Cancellable"), "cancellable op reports deadline error, not CancellationError")
      } catch {
        r.check(false, "cancellable op threw \(type(of: error)): \(error)")
      }
      try? await Task.sleep(for: .milliseconds(1200))
      r.check(!flag.value, "timed-out work task was cancelled")
    }

    // 5. Races between operation and timer resolve exactly once
    do {
      let n = 40
      var outcomes = 0
      await withTaskGroup(of: Int.self) { group in
        for i in 0..<n {
          group.addTask { @MainActor in
            do {
              _ = try await withDeadline(.milliseconds(100), kind: "Race\(i)") { () async throws -> Int in
                await uncancellableWait(0.095 + Double(i % 5) * 0.0025)
                return i
              }
              return 1
            } catch {
              return 1
            }
          }
        }
        for await o in group { outcomes += o }
      }
      try? await Task.sleep(for: .milliseconds(400))
      r.check(outcomes == n, "each of \(n) racing calls resumed exactly once (got \(outcomes))")
    }

    print("failures=\(r.failures)")
    exit(r.failures == 0 ? 0 : 1)
  }
}

// ---- Code below is extracted verbatim from extension/NitroWidgetConfiguration.swift ----
