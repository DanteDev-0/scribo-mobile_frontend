import { useCallback, useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";

export default function useTabSwipeLock() {
  const navigation = useNavigation();
  const isLockedRef = useRef(false);

  const lock = useCallback(() => {
    if (isLockedRef.current) return;
    isLockedRef.current = true;
    navigation.setOptions({ swipeEnabled: false });
  }, [navigation]);

  const unlock = useCallback(() => {
    if (!isLockedRef.current) return;
    isLockedRef.current = false;
    navigation.setOptions({ swipeEnabled: true });
  }, [navigation]);

  useEffect(() => {
    return () => {
      if (isLockedRef.current) {
        navigation.setOptions({ swipeEnabled: true });
      }
    };
  }, [navigation]);

  return {
    containerHandlers: {
      onTouchStart: lock,
      onTouchEnd: unlock,
      onTouchCancel: unlock,
    },
    scrollHandlers: {
      onScrollBeginDrag: lock,
      onScrollEndDrag: unlock,
      onMomentumScrollEnd: unlock,
    },
  };
}
