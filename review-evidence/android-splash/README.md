# Android splash handoff on Pixel 10

Release builds of the same chat app ran on one physical Pixel 10 with Android 16 (CP1A.260505.005). Each launch started a new process from Home with the system animations at 1×. Screen recording ran on the phone with live mirroring off. The JavaScript bundle and native runtime library were byte-identical across the five timing builds. Each APK received its release DEX metadata and the same full ART compilation.

| Build | Lost chat | First chat | Sustained chat | Readable chat | Android TotalTime |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current main without the exit listener | 6/6 | 84 | 202.5 | 262 | 121.5 |
| Current main | 6/6 | 83 | 119 | 119 | 134.5 |
| Patched | 0/6 | 83 | 83 | 100.5 | 122.5 |
| Parent of #1024 | 4/4 | 84 | 202 | 269 | 118.5 |
| Merge of #1024 | 4/4 | 82.5 | 117.5 | 117.5 | 114 |

Times are medians in milliseconds. Android TotalTime comes from `am start -W`. The three optical timings start at the first changed Home frame. The message matcher compares the transcript with a settled frame of the same launch. First chat requires correlation of at least 0.75. Sustained chat starts when every recorded frame through that reference meets the threshold. Readable chat also requires half the settled contrast. A lost chat crossed below the correlation threshold after appearing. The screen recording resolves changes at roughly 17 ms intervals.

Current main was `cff4f408`. Six matched rounds rotated the order of current main, a control with only #1024’s exit listener removed, and the patch. A second comparison alternated four pairs of the exact parent (`4a574313`) and merge (`15814d51`) of #1024. The benchmark app used its chat UI and launch theme with a plain `NitroActivity`. The framework supplied the entire splash behavior. [Per-launch measurements](launches.csv)

![Frames aligned at the first visible chat for each build](launch-frames.png)

## What Android transferred

In a separate Perfetto launch on current main, System UI built the starting splash. The Activity then built its own `SplashScreenView`. Android recorded `transferSplashscreenView` at frame commit and `reportSplashscreenViewShown` 12.26 ms later, just before dispatching the exit listener. With the patch, Android still transferred the copy and dispatched the callback. With only the exit listener removed, the trace showed the System UI splash and no Activity-side build or transfer. The historical parent recordings show that the visible interruption predates #1024. The listener in #1024 introduced the Activity-side copy and shortened the interruption on this phone. [Perfetto events](transfer-events.csv) · [Android 16 transfer and callback](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-16.0.0_r1/core/java/android/app/ActivityThread.java#L4777-L4851)

## Branded launcher starts

The branded fixture used Nitro’s example launch theme and purple logo. JavaScript mounted the same chat behind the splash. In two launches it released the splash immediately, and in two it called `hideSplashScreen()` on a 1.5 s timer. Each launch started by tapping the installed app’s launcher icon. In the delayed pair, consecutive recorded frames held the logo for 1,666 and 1,618 ms before chat appeared. The immediate-release pair reached chat in the opening animation. After sending a held launch to Home and bringing the same Activity back, the chat was visible and receiving messages.

![Branded launches with immediate and delayed JavaScript release](branded-frames.png)
