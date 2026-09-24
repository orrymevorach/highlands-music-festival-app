import AsyncStorage from '@react-native-async-storage/async-storage';

const INSTALLATION_ID_KEY = 'highlands-installation-id';

export async function getInstallationId() {
  const existingId = await AsyncStorage.getItem(INSTALLATION_ID_KEY);

  if (existingId) {
    return existingId;
  }

  const installationId = `installation-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  await AsyncStorage.setItem(INSTALLATION_ID_KEY, installationId);
  return installationId;
}
