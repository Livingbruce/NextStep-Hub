import * as Network from "expo-network";

export async function isOffline() {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === false || state.isInternetReachable === false;
  } catch {
    return false;
  }
}

export async function isOnWiFi() {
  try {
    const state = await Network.getNetworkStateAsync();
    return (
      state.isConnected !== false &&
      state.isInternetReachable !== false &&
      state.type === Network.NetworkStateType.WIFI
    );
  } catch {
    return false;
  }
}
