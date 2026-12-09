import type { Frame } from "./specs/Frame";
import type { View } from "./specs/View.nitro";

/** Props every view takes to observe its layout. */
export interface LayoutEventProps {
  /**
   * Called with the view's frame once a layout pass first places it, and after each layout pass that changes it.
   * The frame is in the parent's coordinates, as `getFrame()` returns it, so transforms don't change it.
   * It runs after the React commit that caused the layout pass has finished.
   */
  onLayout?: (frame: Frame) => void;
}

type LayoutListener = NonNullable<LayoutEventProps["onLayout"]>;

interface LayoutSubscription {
  listener: LayoutListener;
  /** The frame last reported, or undefined before the first report. */
  frame: Frame | undefined;
}

// Only views with an `onLayout` prop are here, so other views cost nothing after a layout pass.
const subscriptions = new Map<View, LayoutSubscription>();
let isDispatchScheduled = false;

function isLayoutListener(value: unknown): value is LayoutListener {
  return typeof value === "function";
}

/** Applies a view's `onLayout` prop. A new function for the same view keeps the last reported frame. */
export function setLayoutListener(view: View, listener: unknown): void {
  if (!isLayoutListener(listener)) {
    subscriptions.delete(view);
    return;
  }
  const subscription = subscriptions.get(view);
  if (subscription === undefined) {
    subscriptions.set(view, { listener: listener, frame: undefined });
  } else {
    subscription.listener = listener;
  }
}

export function removeLayoutListener(view: View): void {
  subscriptions.delete(view);
}

/**
 * Call after a layout pass. Reports changed frames in a microtask, after the React commit that runs the layout pass
 * has finished, so a listener can update state.
 */
export function scheduleLayoutEvents(): void {
  if (isDispatchScheduled || subscriptions.size === 0) {
    return;
  }
  isDispatchScheduled = true;
  queueMicrotask(dispatchLayoutEvents);
}

function dispatchLayoutEvents(): void {
  isDispatchScheduled = false;
  let failed = false;
  let firstError: unknown;
  for (const [view, subscription] of subscriptions) {
    const frame = view.getFrame();
    const previous = subscription.frame;
    if (
      previous !== undefined &&
      previous.x === frame.x &&
      previous.y === frame.y &&
      previous.width === frame.width &&
      previous.height === frame.height
    ) {
      continue;
    }
    subscription.frame = frame;
    // One failing listener doesn't keep the others from their frames.
    try {
      subscription.listener(frame);
    } catch (error) {
      if (!failed) {
        failed = true;
        firstError = error;
      }
    }
  }
  if (failed) {
    throw firstError;
  }
}
