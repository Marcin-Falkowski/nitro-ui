import React from "react";
import { Text } from "../../src/index";

export const ok1 = <Text numberOfLines={1}>Hello</Text>;
export const ok2 = <Text iosRenderer="label" numberOfLines={3}>Hello</Text>;
export const ok3 = <Text iosRenderer="core-text" numberOfLines={1}>Hello</Text>;
