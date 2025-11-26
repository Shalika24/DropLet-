# DropLet Expo App Structure

This project follows a conventional Expo + React Native layout using a `src/` directory.

## Structure

- `src/App.js` – App entry that mounts navigation and global providers
- `src/navigation/` – Navigators (stack/tab) and deep linking config
- `src/screens/` – Screen components (one per route)
- `src/components/` – Reusable UI/presentational components
- `src/context/` – React Context providers and state
- `src/hooks/` – Custom React hooks
- `src/services/` – API clients, storage, and data access
- `src/utils/` – Utility helpers and pure functions
- `src/constants/` – App-wide constants and config
- `src/theme/` – Theme tokens and styles
- `assets/` – App icons, splash, images, fonts

The root `App.js` and `index.js` forward to `src/App.js` to keep tooling compatibility.

## Adding a new screen

1. Create a file under `src/screens/`, e.g., `ProfileScreen.jsx`.
2. Export a React component as the default export.
3. Add it to a navigator in `src/navigation/AppNavigator.jsx`:

```js
<Stack.Screen name="Profile" component={ProfileScreen} />
```

## Getting started

- Install dependencies if needed, then run the app:

```sh
# Start Metro and choose a platform
npm run start
# or directly
npm run android
npm run ios
npm run web
```

Expo SDK: see `package.json`.

### Notifications and AI tips

- The dashboard shows a **Daily Water Tip** powered by the backend's `/api/quotes/daily` endpoint.
- The tip will schedule a local notification each day (8 PM by default). Install the dependency once:

```sh
npx expo install expo-notifications
```

- Ensure your backend has `OPENAI_API_KEY` configured to receive AI-generated quotes; otherwise, a rule-based tip is displayed.

## Connecting to the backend API

The goals screens call the Node/Express backend directly through the helpers in `src/services/goalApi.js`. Configure the API base URL via Expo environment variables so the app works on both simulators and devices.

1. Ensure the backend is running locally (see the `backend/` project) on port `4000` or your preferred port.
2. Create a `.env` file in the project root (or reuse an existing one) and set `EXPO_PUBLIC_API_URL` to your backend origin. For example:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.42:4000
```

3. Restart the Expo dev server after changing environment variables:

```sh
npx expo start -c
```

If `EXPO_PUBLIC_API_URL` is not provided, the app falls back to `http://10.0.2.2:4000` on Android emulators and `http://localhost:4000` on iOS simulators/web.