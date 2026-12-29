import { useMessages } from "gt-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";

import { StandaloneStack } from "../nested-stacks";
import { pageRoute } from "../route-options";
import { getCompactBrandHeaderOptions } from "./brand-header-options";
import { WorkspaceTabDock } from "./WorkspaceTabDock";

/** UIKit's tab bar height on iPad, above the safe area. */
const TAB_BAR_HEIGHT = 50;

/** The iOS sidebar column hosts its own stack so it gets a native bar with the brand title. */
export function WorkspaceSidebarColumn(props: {
  readonly width: number;
  readonly children: ReactNode;
}) {
  const m = useMessages();
  const insets = useSafeAreaInsets();
  const options = {
    ...pageRoute(),
    ...getCompactBrandHeaderOptions({ fontSize: 18, fontWeight: "800" }, m),
  };
  return (
    <View
      testID="thread-navigation-sidebar"
      className="flex-1 border-border bg-drawer"
      style={{ borderRightWidth: StyleSheet.hairlineWidth, width: props.width }}
    >
      {/* The tab bar is opaque before iOS 26, so the list ends above it. */}
      <SafeAreaInsetsContext value={{ ...insets, bottom: 0 }}>
        <View className="flex-1">
          <StandaloneStack surface="sidebar" options={options}>
            {props.children}
          </StandaloneStack>
        </View>
      </SafeAreaInsetsContext>
      <View style={{ height: TAB_BAR_HEIGHT + insets.bottom }} />
      <WorkspaceTabDock placement="column" />
    </View>
  );
}
