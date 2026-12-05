import { Text, type TextProps } from './index'

const ok1: TextProps = { numberOfLines: 1, iosRenderer: 'core-text', children: 'x' }
const ok2: TextProps = { iosRenderer: 'label', numberOfLines: 2, children: 'x' }
const ok3: TextProps = { children: 'x' }

// @ts-expect-error core-text requires numberOfLines=1
const bad1: TextProps = { iosRenderer: 'core-text', children: 'x' }
// @ts-expect-error core-text rejects other line counts
const bad2: TextProps = { iosRenderer: 'core-text', numberOfLines: 2, children: 'x' }

void Text
void ok1
void ok2
void ok3
void bad1
void bad2
