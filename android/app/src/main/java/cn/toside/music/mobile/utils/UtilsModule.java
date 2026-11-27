package cn.toside.music.mobile.utils;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.util.Log;
import android.util.LruCache;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.app.LocaleManagerCompat;
import androidx.core.content.FileProvider;
import androidx.core.os.LocaleListCompat;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.WritableNativeArray;

import java.io.File;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

public class UtilsModule extends ReactContextBaseJavaModule {
  private final ReactApplicationContext reactContext;
  private final LruCache<String, String[]> colorCache = new LruCache<>(64);

  private int listenerCount = 0;

  UtilsEvent utilsEvent;

  UtilsModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
    utilsEvent = new UtilsEvent(reactContext);
    registerScreenBroadcastReceiver();
  }

  @Override
  public String getName() {
    return "UtilsModule";
  }

  @ReactMethod
  public void addListener(String eventName) {
    if (listenerCount == 0) {
      // Set up any upstream listeners or background tasks as necessary
    }

    listenerCount += 1;
  }

  @ReactMethod
  public void removeListeners(Integer count) {
    listenerCount -= count;
    if (listenerCount == 0) {
      // Remove upstream listeners, stop unnecessary background tasks
    }
  }

  private void registerScreenBroadcastReceiver() {
    final IntentFilter theFilter = new IntentFilter();
    /** System Defined Broadcast */
    theFilter.addAction(Intent.ACTION_SCREEN_ON);
    theFilter.addAction(Intent.ACTION_SCREEN_OFF);

    BroadcastReceiver screenOnOffReceiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context context, Intent intent) {
        String strAction = intent.getAction();

        WritableMap params = Arguments.createMap();

        switch (Objects.requireNonNull(strAction)) {
          case Intent.ACTION_SCREEN_OFF:

            params.putString("state", "OFF");
            utilsEvent.sendEvent(utilsEvent.SCREEN_STATE, params);
            break;
          case Intent.ACTION_SCREEN_ON:
            params.putString("state", "ON");
            utilsEvent.sendEvent(utilsEvent.SCREEN_STATE, params);
            break;
        }
      }
    };

    reactContext.registerReceiver(screenOnOffReceiver, theFilter);
  }

  @ReactMethod
  public void exitApp() {
    // https://github.com/wumke/react-native-exit-app/blob/master/android/src/main/java/com/github/wumke/RNExitApp/RNExitAppModule.java
    // android.os.Process.killProcess(android.os.Process.myPid());

    // https://stackoverflow.com/questions/6330200/how-to-quit-android-application-programmatically
    Activity currentActivity = reactContext.getCurrentActivity();
    Log.d("Utils", "Exit app...");
    if (currentActivity == null) {
      Log.d("Utils", "killProcess");
      android.os.Process.killProcess(android.os.Process.myPid());
    } else {
      currentActivity.finishAndRemoveTask();
      System.exit(0);
    }
  }

  @ReactMethod
  public void getSupportedAbis(Promise promise) {
    // https://github.com/react-native-device-info/react-native-device-info/blob/ff8f672cb08fa39a887567d6e23e2f08778e8340/android/src/main/java/com/learnium/RNDeviceInfo/RNDeviceModule.java#L877
    WritableArray array = new WritableNativeArray();
    for (String abi : Build.SUPPORTED_ABIS) {
      array.pushString(abi);
    }
    promise.resolve(array);
  }

  @ReactMethod
  public void installApk(String filePath, String fileProviderAuthority, Promise promise) {
    // https://github.com/mikehardy/react-native-update-apk/blob/master/android/src/main/java/net/mikehardy/rnupdateapk/RNUpdateAPK.java
    File file = new File(filePath);
    if (!file.exists()) {
      Log.e("Utils", "installApk: file doe snot exist '" + filePath + "'");
      // FIXME this should take a promise and fail it
      promise.reject("Utils", "installApk: file doe snot exist '" + filePath + "'");
      return;
    }

    if (Build.VERSION.SDK_INT >= 24) {
      // API24 and up has a package installer that can handle FileProvider content:// URIs
      Uri contentUri;
      try {
        contentUri = FileProvider.getUriForFile(getReactApplicationContext(), fileProviderAuthority, file);
      } catch (Exception e) {
        // FIXME should be a Promise.reject really
        Log.e("Utils", "installApk exception with authority name '" + fileProviderAuthority + "'", e);
        promise.reject("Utils", "installApk exception with authority name '" + fileProviderAuthority + "'");
        return;
        // throw e;
      }
      Intent installApp = new Intent(Intent.ACTION_INSTALL_PACKAGE);
      installApp.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      installApp.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      installApp.setData(contentUri);
      installApp.putExtra(Intent.EXTRA_INSTALLER_PACKAGE_NAME, reactContext.getApplicationInfo().packageName);
      reactContext.startActivity(installApp);
      promise.resolve(null);
    } else {
      // Old APIs do not handle content:// URIs, so use an old file:// style
      String cmd = "chmod 777 " + file;
      try {
        Runtime.getRuntime().exec(cmd);
      } catch (Exception e) {
        // e.printStackTrace();
        Log.e("Utils", "installApk exception : " + e.getMessage(), e);
        promise.reject("Utils", e.getMessage());
      }
      Intent intent = new Intent(Intent.ACTION_VIEW);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      intent.setDataAndType(Uri.parse("file://" + file), "application/vnd.android.package-archive");
      reactContext.startActivity(intent);
      promise.resolve(null);
    }
  }

  @ReactMethod
  public void screenkeepAwake() {
    // https://github.com/corbt/react-native-keep-awake/blob/master/android/src/main/java/com/corbt/keepawake/KCKeepAwake.java
    final Activity activity = getCurrentActivity();

    if (activity != null) {
      activity.runOnUiThread(() -> {
        activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      });
    }
  }

  @ReactMethod
  public void screenUnkeepAwake() {
    // https://github.com/corbt/react-native-keep-awake/blob/master/android/src/main/java/com/corbt/keepawake/KCKeepAwake.java
    final Activity activity = getCurrentActivity();

    if (activity != null) {
      activity.runOnUiThread(() -> {
        activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      });
    }
  }

  /**
   Gets the device's WiFi interface IP address
   @return device's WiFi IP if connected to WiFi, else '0.0.0.0'
   */
  @ReactMethod
  public void getWIFIIPV4Address(final Promise promise) throws Exception {
    // https://github.com/pusherman/react-native-network-info/blob/master/android/src/main/java/com/pusherman/networkinfo/RNNetworkInfo.java
    WifiManager wifi = (WifiManager) reactContext.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
    new Thread(new Runnable() {
      public void run() {
        try {
          WifiInfo info = wifi.getConnectionInfo();
          int ipAddress = info.getIpAddress();
          @SuppressLint("DefaultLocale") String stringip = String.format("%d.%d.%d.%d", (ipAddress & 0xff), (ipAddress >> 8 & 0xff),
            (ipAddress >> 16 & 0xff), (ipAddress >> 24 & 0xff));
          promise.resolve(stringip);
        }catch (Exception e) {
          promise.resolve(null);
        }
      }
    }).start();
  }

  // https://stackoverflow.com/a/26117646
  @ReactMethod
  public void getDeviceName(final Promise promise) {
    String manufacturer = Build.MANUFACTURER;
    String model = Build.MODEL;
    if (model.startsWith(manufacturer)) {
      promise.resolve(capitalize(model));
    } else {
      promise.resolve(capitalize(manufacturer) + " " + model);
    }
  }
  private String capitalize(String s) {
    if (s == null || s.isEmpty()) {
      return "";
    }
    char first = s.charAt(0);
    if (Character.isUpperCase(first)) {
      return s;
    } else {
      return Character.toUpperCase(first) + s.substring(1);
    }
  }

  @ReactMethod
  public void isNotificationsEnabled(final Promise promise) {
    new Thread(() -> {
      boolean enabled = NotificationPermissionUtil.isNotificationsEnabled(
        reactContext.getApplicationContext());
      promise.resolve(enabled);
    }).start();
  }

  @ReactMethod
  public void openNotificationPermissionActivity(Promise promise) {
    new Thread(() -> {
      boolean result = NotificationPermissionUtil.openNotificationPermissionActivity(
        reactContext.getApplicationContext());
      promise.resolve(result);
    }).start();
  }

  @ReactMethod
  public void shareText(String shareTitle, String title, String text) {
    Intent shareIntent = new Intent(Intent.ACTION_SEND);
    shareIntent.setType("text/plain");
    shareIntent.putExtra(Intent.EXTRA_TEXT,text);
    shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
    Objects.requireNonNull(reactContext.getCurrentActivity()).startActivity(Intent.createChooser(shareIntent, shareTitle));
  }

  // https://stackoverflow.com/questions/73463341/in-per-app-language-how-to-get-app-locale-in-api-33-if-system-locale-is-diffe
  @ReactMethod
  public void getSystemLocales(Promise promise) {
    Locale locale = null;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      LocaleListCompat list = LocaleManagerCompat.getSystemLocales(reactContext);
      if (!list.isEmpty()) {
        locale = list.get(0);
      } else {
        promise.resolve(null);
        return;
      }
    } else {
      locale = Locale.getDefault();
    }
    if (locale == null) {
      promise.resolve("");
      return;
    }

    // 格式化成 zh_cn、en_us 等
    String language = locale.getLanguage(); // zh, en
    String country = locale.getCountry();   // CN, US
    String localeStr;

    if (!country.isEmpty()) {
      localeStr = language.toLowerCase() + "_" + country.toLowerCase();
    } else {
      localeStr = language.toLowerCase();
    }

    promise.resolve(localeStr);
  }

  // https://github.com/Anthonyzou/react-native-full-screen/blob/master/android/src/main/java/com/rn/full/screen/FullScreen.java
  //  @ReactMethod
  //  public void onFullScreen() {
  //    UiThreadUtil.runOnUiThread(() -> {
  //      Activity currentActivity = reactContext.getCurrentActivity();
  //      if (currentActivity == null) return;
  //      currentActivity.getWindow().getDecorView().setSystemUiVisibility(
  //        View.SYSTEM_UI_FLAG_LAYOUT_STABLE
  //          | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
  //          | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
  //          | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION // hide nav bar
  //          | View.SYSTEM_UI_FLAG_FULLSCREEN // hide status bar
  //          | View.SYSTEM_UI_FLAG_IMMERSIVE
  //      );
  //    });
  //  }
  //  @ReactMethod
  //  public void offFullScreen() {
  //    UiThreadUtil.runOnUiThread(() -> {
  //      Activity currentActivity = reactContext.getCurrentActivity();
  //      if (currentActivity == null) return;
  //      currentActivity.getWindow().getDecorView().setSystemUiVisibility(
  //        View.SYSTEM_UI_FLAG_LAYOUT_STABLE
  //          | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
  //          | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
  //      );
  //    });
  //  }

  @ReactMethod
  public void getWindowSize(Promise promise) {
    WritableMap params = Arguments.createMap();

    Activity currentActivity = reactContext.getCurrentActivity();
    if (currentActivity == null) {
      params.putInt("width", 0);
      params.putInt("height", 0);
      promise.resolve(params);
      return;
    }
    // 获取当前应用可用区域大小
    Window window = currentActivity.getWindow();
    Rect rect = new Rect();
    window.getDecorView().getWindowVisibleDisplayFrame(rect);
    // View decorView = window.getDecorView();
    // int width = decorView.getMeasuredWidth();
    // int height = decorView.getMeasuredHeight();
    params.putInt("width", rect.width());
    params.putInt("height", rect.height());
    promise.resolve(params);
  }

  @ReactMethod
  public void isIgnoringBatteryOptimization(Promise promise) {
    new Thread(() -> {
      boolean result = BatteryOptimizationUtil.isIgnoringBatteryOptimization(
        reactContext.getApplicationContext(),
        reactContext.getPackageName()
      );
      promise.resolve(result);
    }).start();
  }

  @ReactMethod
  public void requestIgnoreBatteryOptimization(Promise promise) {
    new Thread(() -> {
      try {
        boolean result = BatteryOptimizationUtil.requestIgnoreBatteryOptimization(
          reactContext.getApplicationContext(),
          reactContext.getPackageName()
        );
        promise.resolve(result);
      } catch (Exception e) {
        promise.reject("ERROR", e);
      }
    }).start();
  }

  @ReactMethod
  public void extractImageColors(final String imageUrl, final Promise promise) {
    if (imageUrl == null || imageUrl.trim().isEmpty()) {
      promise.resolve(Arguments.createArray());
      return;
    }
    String[] cached = colorCache.get(imageUrl);
    if (cached != null) {
      WritableArray arr = Arguments.createArray();
      for (String hex : cached) arr.pushString(hex);
      promise.resolve(arr);
      return;
    }
    new Thread(() -> {
      Bitmap raw = null;
      Bitmap scaled = null;
      HttpURLConnection conn = null;
      InputStream input = null;
      try {
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = 4;
        opts.inPreferredConfig = Bitmap.Config.RGB_565;

        if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
          URL url = new URL(imageUrl);
          conn = (HttpURLConnection) url.openConnection();
          conn.setConnectTimeout(4500);
          conn.setReadTimeout(4500);
          conn.setRequestProperty("User-Agent", "Mozilla/5.0");
          conn.setInstanceFollowRedirects(true);
          conn.connect();
          if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 300) {
            input = conn.getInputStream();
            raw = BitmapFactory.decodeStream(input, null, opts);
          }
        } else if (imageUrl.startsWith("content://")) {
          input = reactContext.getContentResolver().openInputStream(Uri.parse(imageUrl));
          if (input != null) raw = BitmapFactory.decodeStream(input, null, opts);
        } else {
          String path = imageUrl.startsWith("file://") ? imageUrl.substring(7) : imageUrl;
          raw = BitmapFactory.decodeFile(path, opts);
        }

        if (raw == null) {
          promise.resolve(Arguments.createArray());
          return;
        }

        scaled = Bitmap.createScaledBitmap(raw, 32, 32, true);
        String[] palette = computeDominantPalette(scaled);
        colorCache.put(imageUrl, palette);
        WritableArray arr = Arguments.createArray();
        for (String hex : palette) arr.pushString(hex);
        promise.resolve(arr);
      } catch (Exception e) {
        promise.resolve(Arguments.createArray());
      } finally {
        if (input != null) {
          try { input.close(); } catch (Exception ignored) {}
        }
        if (conn != null) conn.disconnect();
        if (scaled != null && scaled != raw) scaled.recycle();
        if (raw != null) raw.recycle();
      }
    }).start();
  }

  private String[] computeDominantPalette(Bitmap bitmap) {
    final int BINS = 12;
    double[] binWeight = new double[BINS];
    double[] binR = new double[BINS];
    double[] binG = new double[BINS];
    double[] binB = new double[BINS];

    double allWeight = 0;
    double allR = 0, allG = 0, allB = 0;
    float[] hsv = new float[3];

    int w = bitmap.getWidth();
    int h = bitmap.getHeight();
    int[] pixels = new int[w * h];
    bitmap.getPixels(pixels, 0, w, 0, 0, w, h);

    for (int pixel : pixels) {
      int r = Color.red(pixel);
      int g = Color.green(pixel);
      int b = Color.blue(pixel);
      Color.RGBToHSV(r, g, b, hsv);
      float hue = hsv[0];
      float sat = hsv[1];
      float val = hsv[2];

      allWeight += 1.0;
      allR += r;
      allG += g;
      allB += b;

      if (val < 0.14f || (sat < 0.10f && val > 0.90f)) continue;
      int bin = ((int) (hue / 30f)) % BINS;
      double weight = (0.3 + sat * 1.6) * (0.4 + Math.min(val, 0.9f) * 0.7);
      binWeight[bin] += weight;
      binR[bin] += r * weight;
      binG[bin] += g * weight;
      binB[bin] += b * weight;
    }

    List<Integer> order = new ArrayList<>();
    for (int i = 0; i < BINS; i++) {
      if (binWeight[i] > 0.5) order.add(i);
    }
    Collections.sort(order, (a, b) -> Double.compare(binWeight[b], binWeight[a]));

    List<Integer> picked = new ArrayList<>();
    for (int bin : order) {
      boolean far = true;
      for (int p : picked) {
        int dist = Math.min(Math.abs(bin - p), BINS - Math.abs(bin - p));
        if (dist < 2) {
          far = false;
          break;
        }
      }
      if (far) picked.add(bin);
      if (picked.size() >= 3) break;
    }
    for (int bin : order) {
      if (picked.size() >= 3) break;
      if (!picked.contains(bin)) picked.add(bin);
    }

    List<String> result = new ArrayList<>();
    for (int bin : picked) {
      int r = (int) Math.round(binR[bin] / binWeight[bin]);
      int g = (int) Math.round(binG[bin] / binWeight[bin]);
      int b = (int) Math.round(binB[bin] / binWeight[bin]);
      result.add(normalizeAccentHex(r, g, b));
    }

    if (result.isEmpty() && allWeight > 0) {
      int r = (int) Math.round(allR / allWeight);
      int g = (int) Math.round(allG / allWeight);
      int b = (int) Math.round(allB / allWeight);
      result.add(normalizeAccentHex(r, g, b));
    }

    // Ensure at least 3 harmonious colors for rich multi-orb fluid gradient
    if (!result.isEmpty()) {
      int base = Color.parseColor(result.get(0));
      float[] baseHsv = new float[3];
      Color.colorToHSV(base, baseHsv);
      if (result.size() < 2) {
        float[] c2 = new float[]{(baseHsv[0] + 32f) % 360f, Math.max(baseHsv[1], 0.38f), Math.min(Math.max(baseHsv[2], 0.55f), 0.85f)};
        result.add(String.format(Locale.US, "#%06X", (0xFFFFFF & Color.HSVToColor(c2))));
      }
      if (result.size() < 3) {
        float[] c3 = new float[]{(baseHsv[0] + 325f) % 360f, Math.max(baseHsv[1] * 0.85f, 0.30f), Math.min(Math.max(baseHsv[2] * 0.92f, 0.48f), 0.82f)};
        result.add(String.format(Locale.US, "#%06X", (0xFFFFFF & Color.HSVToColor(c3))));
      }
    }

    return result.toArray(new String[0]);
  }

  private String normalizeAccentHex(int r, int g, int b) {
    float[] hsv = new float[3];
    Color.RGBToHSV(r, g, b, hsv);
    if (hsv[1] > 0.08f) {
      hsv[1] = Math.min(Math.max(hsv[1] * 1.12f, 0.34f), 0.86f);
    }
    hsv[2] = Math.min(Math.max(hsv[2], 0.42f), 0.86f);
    int rgb = Color.HSVToColor(hsv);
    return String.format(Locale.US, "#%06X", (0xFFFFFF & rgb));
  }
}

