package cn.toside.music.mobile.glass;

import android.graphics.Color;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.ViewGroupManager;
import com.facebook.react.uimanager.annotations.ReactProp;

public class GlassBlurViewManager extends ViewGroupManager<GlassBlurView> {
  public static final String REACT_CLASS = "LXGlassBlurView";

  @NonNull
  @Override
  public String getName() {
    return REACT_CLASS;
  }

  @NonNull
  @Override
  protected GlassBlurView createViewInstance(@NonNull ThemedReactContext reactContext) {
    return new GlassBlurView(reactContext);
  }

  @ReactProp(name = "blurRadius", defaultFloat = 22f)
  public void setBlurRadius(GlassBlurView view, float blurRadius) {
    view.setBlurRadiusDp(blurRadius);
  }

  @ReactProp(name = "cornerRadius", defaultFloat = 20f)
  public void setCornerRadius(GlassBlurView view, float cornerRadius) {
    view.setCornerRadiusDp(cornerRadius);
  }

  @ReactProp(name = "tintColor", customType = "Color")
  public void setTintColor(GlassBlurView view, @Nullable Integer color) {
    view.setTintColor(color != null ? color : 0xB8FFFFFF);
  }

  @ReactProp(name = "glassBorderColor", customType = "Color")
  public void setGlassBorderColor(GlassBlurView view, @Nullable Integer color) {
    view.setGlassBorderColor(color != null ? color : 0x70FFFFFF);
  }

  @ReactProp(name = "highlightColor", customType = "Color")
  public void setHighlightColor(GlassBlurView view, @Nullable Integer color) {
    view.setHighlightColor(color != null ? color : 0xEEFFFFFF);
  }

  @ReactProp(name = "fallbackBaseColor", customType = "Color")
  public void setFallbackBaseColor(GlassBlurView view, @Nullable Integer color) {
    view.setFallbackBaseColor(color != null ? color : Color.WHITE);
  }

  @ReactProp(name = "glowColor", customType = "Color")
  public void setGlowColor(GlassBlurView view, @Nullable Integer color) {
    view.setGlowColor(color != null ? color : 0xFF6B6CF6);
  }

  @ReactProp(name = "glowIntensity", defaultFloat = 0.28f)
  public void setGlowIntensity(GlassBlurView view, float intensity) {
    view.setGlowIntensity(intensity);
  }

  @ReactProp(name = "isDark", defaultBoolean = false)
  public void setIsDark(GlassBlurView view, boolean isDark) {
    view.setIsDark(isDark);
  }

  @ReactProp(name = "liveBlur", defaultBoolean = true)
  public void setLiveBlur(GlassBlurView view, boolean liveBlur) {
    view.setLiveBlur(liveBlur);
  }
}
