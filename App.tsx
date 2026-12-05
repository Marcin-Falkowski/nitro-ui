import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TapGestureRecognizer, View } from 'nitro-ui-renderer';
import { Text } from './Text';

export function App({ onReady }: { onReady: () => void }) {
  const boxRef = useRef<any>(null);
  const [result, setResult] = useState<'idle' | 'pass' | 'fail'>('idle');

  useLayoutEffect(() => {
    onReady();
  }, [onReady]);

  const runGesture = useMemo(() => {
    const tap = new TapGestureRecognizer();
    tap.onTap = () => {
      const view = boxRef.current;
      if (!view) {
        setResult('fail');
        return;
      }

      try {
        view.setScale(1.2, 1.2, 1);
        const before = view.getFrameInWindow();
        view.opacity = 0;
        view.opacity = 1;
        view.setScale(1, 1, 1);
        const after = view.getFrameInWindow();

        const beforeScaled = before.width > 130;
        const afterRestored = after.width < 130;
        setResult(beforeScaled && afterRestored ? 'pass' : 'fail');
      } catch {
        setResult('fail');
      }
    };
    return [tap];
  }, []);

  return (
    <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text layout={{ marginBottom: 12 }}>READY</Text>
      <Text
        gestureRecognizers={runGesture}
        layout={{ paddingHorizontal: 12, paddingVertical: 10, marginBottom: 20 }}
        style={{ background: 'rgba(120, 120, 128, 0.16)', cornerRadius: 8, cornerCurve: 'continuous' }}
      >
        Run reset after hide/show
      </Text>
      <View
        ref={boxRef}
        layout={{ width: 120, height: 60, marginBottom: 20 }}
        style={{ background: 'rgba(120, 120, 128, 0.28)', cornerRadius: 30, cornerCurve: 'continuous' }}
      />
      {result === 'pass' ? (
        <Text>after reset: width restored</Text>
      ) : (
        <Text>before reset: scaled wider</Text>
      )}
    </View>
  );
}