package cn.toside.music.mobile.glass;

import android.app.Activity;
import android.content.Context;
import android.content.ContextWrapper;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.RecordingCanvas;
import android.graphics.RenderEffect;
import android.graphics.RenderNode;
import android.graphics.Shader;
import android.os.Build;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.View;
import android.view.ViewOutlineProvider;
import android.view.ViewTreeObserver;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.views.view.ReactViewGroup;

/**
 * 硬件加速实时液态磨砂玻璃容器（带光学光晕）：
 * - 软件 GlassCaptureCanvas 捕获背后 1/8 缩略图，不污染任意 View 的硬件显示列表；
 * - Android 12+ (API 31+) 使用 RenderNode + RenderEffect 硬件实时高斯模糊与色彩增强；
 * - Android 9+ (API 28+) 支持彩色外层环境光晕（OutlineAmbient/SpotShadowColor）与内层顶部柔光漫射。
 */
public class GlassBlurView extends ReactViewGroup {
  private static final float SCALE_FACTOR = 8f;
  private static boolean sIsCapturing = false;

  private static final class GlassCaptureCanvas extends Canvas {
    GlassCaptureCanvas(@NonNull Bitmap bitmap) {
      super(bitmap);
    }
  }

  @Nullable
  private RenderNode blurNode;
  @Nullable
  private Bitmap captureBitmap;
  @Nullable
  private GlassCaptureCanvas captureCanvas;
  private int captureW = 0;
  private int captureH = 0;

  private boolean hasBlurFrame = false;
  private boolean liveBlur = true;
  private boolean isDark = false;
  private boolean preDrawAttached = false;

  private float blurRadiusPx;
  private float cornerRadiusPx;
  private float strokeWidthPx;

  private int tintColor = 0xBDFFFFFF;
  private int borderColor = 0x18111218;
  private int highlightColor = 0xF5FFFFFF;
  private int fallbackBaseColor = Color.WHITE;
  private int glowColor = 0xFF6B6CF6;
  private float glowIntensity = 0.22f;

  private final int[] rootLoc = new int[2];
  private final int[] selfLoc = new int[2];
  private final RectF rectF = new RectF();
  private final RectF strokeRectF = new RectF();

  private final Paint bitmapPaint = new Paint(Paint.FILTER_BITMAP_FLAG);
  private final Paint tintPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Paint glowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Paint sheenPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Paint borderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

  @Nullable
  private View cachedRootView;

  private final ViewTreeObserver.OnPreDrawListener preDrawListener = () -> {
    updateBlur();
    return true;
  };

  public GlassBlurView(Context context) {
    super(context);
    setWillNotDraw(false);
    DisplayMetrics dm = context.getResources().getDisplayMetrics();
    blurRadiusPx = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 22f, dm);
    cornerRadiusPx = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 20f, dm);
    strokeWidthPx = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 1.1f, dm);

    borderPaint.setStyle(Paint.Style.STROKE);
    borderPaint.setStrokeWidth(strokeWidthPx);
    tintPaint.setStyle(Paint.Style.FILL);
    tintPaint.setColor(tintColor);
    glowPaint.setStyle(Paint.Style.FILL);
    sheenPaint.setStyle(Paint.Style.FILL);

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      blurNode = new RenderNode("LXGlassBlur");
      applyBlurEffect();
    }

    applyOutlineShadowGlow();

    setOutlineProvider(new ViewOutlineProvider() {
      @Override
      public void getOutline(View view, Outline outline) {
        int vw = view.getWidth();
        int vh = view.getHeight();
        if (vw <= 0 || vh <= 0) return;
        float r = Math.min(cornerRadiusPx, Math.min(vw, vh) / 2f);
        outline.setRoundRect(0, 0, vw, vh, r);
        outline.setAlpha(isDark ? 0.88f : 0.56f);
      }
    });
    setClipToOutline(true);
  }

  private float dpToPx(float dp) {
    return TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      dp,
      getResources().getDisplayMetrics()
    );
  }

  public void setBlurRadiusDp(float dp) {
    float next = Math.max(0f, dpToPx(dp));
    if (Math.abs(next - blurRadiusPx) < 0.5f) return;
    blurRadiusPx = next;
    applyBlurEffect();
    invalidate();
  }

  public void setCornerRadiusDp(float dp) {
    float next = Math.max(0f, dpToPx(dp));
    if (Math.abs(next - cornerRadiusPx) < 0.5f) return;
    cornerRadiusPx = next;
    invalidateOutline();
    invalidate();
  }

  public void setTintColor(int color) {
    if (tintColor == color) return;
    tintColor = color;
    tintPaint.setColor(color);
    invalidate();
  }

  public void setGlassBorderColor(int color) {
    if (borderColor == color) return;
    borderColor = color;
    rebuildShaders(getWidth(), getHeight());
    invalidate();
  }

  public void setHighlightColor(int color) {
    if (highlightColor == color) return;
    highlightColor = color;
    rebuildShaders(getWidth(), getHeight());
    invalidate();
  }

  public void setFallbackBaseColor(int color) {
    if (fallbackBaseColor == color) return;
    fallbackBaseColor = color;
    invalidate();
  }

  public void setGlowColor(int color) {
    if (glowColor == color) return;
    glowColor = color;
    applyOutlineShadowGlow();
    rebuildShaders(getWidth(), getHeight());
    invalidate();
  }

  public void setGlowIntensity(float intensity) {
    float clamped = Math.max(0f, Math.min(1f, intensity));
    if (Math.abs(clamped - glowIntensity) < 0.01f) return;
    glowIntensity = clamped;
    applyOutlineShadowGlow();
    rebuildShaders(getWidth(), getHeight());
    invalidate();
  }

  public void setIsDark(boolean dark) {
    if (isDark == dark) return;
    isDark = dark;
    applyBlurEffect();
    applyOutlineShadowGlow();
    rebuildShaders(getWidth(), getHeight());
    invalidateOutline();
    invalidate();
  }

  public void setLiveBlur(boolean enabled) {
    if (liveBlur == enabled) return;
    liveBlur = enabled;
    if (enabled) {
      attachPreDrawListener();
    } else {
      detachPreDrawListener();
      releaseCaptureBuffer();
      hasBlurFrame = false;
    }
    invalidate();
  }

  private void applyOutlineShadowGlow() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
    int r = Color.red(glowColor);
    int g = Color.green(glowColor);
    int b = Color.blue(glowColor);
    if (glowIntensity <= 0.01f) {
      setOutlineAmbientShadowColor(Color.argb(isDark ? 160 : 56, 0, 0, 0));
      setOutlineSpotShadowColor(Color.argb(isDark ? 180 : 68, 0, 0, 0));
      return;
    }
    int ambientAlpha = Math.round((isDark ? 210 : 128) * Math.min(1f, glowIntensity * 2.2f));
    int spotAlpha = Math.round((isDark ? 245 : 175) * Math.min(1f, glowIntensity * 2.6f));
    setOutlineAmbientShadowColor(Color.argb(ambientAlpha, r, g, b));
    setOutlineSpotShadowColor(Color.argb(spotAlpha, r, g, b));
  }

  private void applyBlurEffect() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || blurNode == null) return;
    if (blurRadiusPx < 1f) {
      blurNode.setRenderEffect(null);
      return;
    }
    float scaledRadius = Math.max(1.2f, blurRadiusPx / SCALE_FACTOR);
    ColorMatrix cm = new ColorMatrix();
    cm.setSaturation(isDark ? 1.18f : 1.24f);
    RenderEffect vibrancy = RenderEffect.createColorFilterEffect(new ColorMatrixColorFilter(cm));
    RenderEffect blur = RenderEffect.createBlurEffect(scaledRadius, scaledRadius, Shader.TileMode.CLAMP);
    blurNode.setRenderEffect(RenderEffect.createChainEffect(blur, vibrancy));
  }

  private void rebuildShaders(int w, int h) {
    if (w <= 0 || h <= 0) return;

    if (glowIntensity > 0.01f) {
      int r = Color.red(glowColor);
      int g = Color.green(glowColor);
      int b = Color.blue(glowColor);
      int innerAlpha = Math.round((isDark ? 72 : 44) * glowIntensity);
      int midAlpha = Math.round((isDark ? 26 : 14) * glowIntensity);
      float radius = Math.max(w * 0.65f, h * 1.15f);
      glowPaint.setShader(new RadialGradient(
        w * 0.5f, h * 0.12f, radius,
        new int[]{Color.argb(innerAlpha, r, g, b), Color.argb(midAlpha, r, g, b), Color.TRANSPARENT},
        new float[]{0f, 0.55f, 1f},
        Shader.TileMode.CLAMP
      ));
    } else {
      glowPaint.setShader(null);
    }

    int topSheen = isDark ? 0x26FFFFFF : 0x72FFFFFF;
    int midSheen = isDark ? 0x05FFFFFF : 0x0EFFFFFF;
    int botSheen = isDark ? 0x16FFFFFF : 0x30FFFFFF;
    sheenPaint.setShader(new LinearGradient(
      0f, 0f, 0f, h,
      new int[]{topSheen, midSheen, botSheen},
      new float[]{0f, 0.46f, 1f},
      Shader.TileMode.CLAMP
    ));
    borderPaint.setShader(new LinearGradient(
      0f, 0f, 0f, h,
      new int[]{highlightColor, borderColor, borderColor},
      new float[]{0f, 0.42f, 1f},
      Shader.TileMode.CLAMP
    ));
  }

  @Nullable
  private View resolveRootContentView() {
    if (cachedRootView != null && cachedRootView.isAttachedToWindow()) {
      return cachedRootView;
    }
    Context ctx = getContext();
    Activity activity = null;
    if (ctx instanceof ThemedReactContext) {
      activity = ((ThemedReactContext) ctx).getCurrentActivity();
    }
    while (activity == null && ctx instanceof ContextWrapper) {
      if (ctx instanceof Activity) {
        activity = (Activity) ctx;
        break;
      }
      ctx = ((ContextWrapper) ctx).getBaseContext();
    }
    if (activity != null && activity.getWindow() != null) {
      View decor = activity.getWindow().getDecorView();
      View content = decor.findViewById(android.R.id.content);
      cachedRootView = content != null ? content : decor;
      return cachedRootView;
    }
    cachedRootView = getRootView();
    return cachedRootView;
  }

  private void ensureCaptureBuffer(int w, int h) {
    if (captureBitmap != null && captureW == w && captureH == h && !captureBitmap.isRecycled()) {
      return;
    }
    releaseCaptureBuffer();
    captureBitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
    captureCanvas = new GlassCaptureCanvas(captureBitmap);
    captureW = w;
    captureH = h;
  }

  private void releaseCaptureBuffer() {
    captureCanvas = null;
    if (captureBitmap != null && !captureBitmap.isRecycled()) {
      captureBitmap.recycle();
    }
    captureBitmap = null;
    captureW = 0;
    captureH = 0;
  }

  private void attachPreDrawListener() {
    if (preDrawAttached || !liveBlur || Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
    if (!isAttachedToWindow()) return;
    ViewTreeObserver vto = getViewTreeObserver();
    if (vto.isAlive()) {
      vto.addOnPreDrawListener(preDrawListener);
      preDrawAttached = true;
    }
  }

  private void detachPreDrawListener() {
    if (!preDrawAttached) return;
    ViewTreeObserver vto = getViewTreeObserver();
    if (vto.isAlive()) {
      vto.removeOnPreDrawListener(preDrawListener);
    }
    preDrawAttached = false;
  }

  @Override
  protected void onAttachedToWindow() {
    super.onAttachedToWindow();
    cachedRootView = null;
    attachPreDrawListener();
    invalidate();
  }

  @Override
  protected void onDetachedFromWindow() {
    detachPreDrawListener();
    cachedRootView = null;
    hasBlurFrame = false;
    releaseCaptureBuffer();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && blurNode != null) {
      blurNode.discardDisplayList();
    }
    super.onDetachedFromWindow();
  }

  @Override
  protected void onSizeChanged(int w, int h, int oldw, int oldh) {
    super.onSizeChanged(w, h, oldw, oldh);
    rectF.set(0f, 0f, w, h);
    float half = strokeWidthPx * 0.5f;
    strokeRectF.set(half, half, Math.max(half, w - half), Math.max(half, h - half));
    rebuildShaders(w, h);
    invalidateOutline();
  }

  private void updateBlur() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || blurNode == null || !liveBlur) return;
    if (sIsCapturing || !isAttachedToWindow() || !isShown() || getAlpha() < 0.02f) return;
    int w = getWidth();
    int h = getHeight();
    if (w <= 0 || h <= 0) return;

    View root = resolveRootContentView();
    if (root == null || root == this) return;
    int rootW = root.getWidth();
    int rootH = root.getHeight();
    if (rootW <= 0 || rootH <= 0) return;

    root.getLocationOnScreen(rootLoc);
    getLocationOnScreen(selfLoc);
    float relX = selfLoc[0] - rootLoc[0];
    float relY = selfLoc[1] - rootLoc[1];

    if (relX + w <= 0 || relX >= rootW || relY + h <= 0 || relY >= rootH) return;

    int scaledW = Math.max(2, (int) Math.ceil(w / SCALE_FACTOR));
    int scaledH = Math.max(2, (int) Math.ceil(h / SCALE_FACTOR));

    ensureCaptureBuffer(scaledW, scaledH);
    if (captureBitmap == null || captureCanvas == null) return;

    captureBitmap.eraseColor(fallbackBaseColor);
    int saveCount = captureCanvas.save();
    sIsCapturing = true;
    try {
      captureCanvas.clipRect(0, 0, scaledW, scaledH);
      captureCanvas.scale(1f / SCALE_FACTOR, 1f / SCALE_FACTOR);
      captureCanvas.translate(-relX, -relY);
      root.draw(captureCanvas);
    } catch (Throwable ignored) {
    } finally {
      captureCanvas.restoreToCount(saveCount);
      sIsCapturing = false;
    }

    blurNode.setPosition(0, 0, scaledW, scaledH);
    RecordingCanvas rc = blurNode.beginRecording(scaledW, scaledH);
    try {
      rc.drawBitmap(captureBitmap, 0f, 0f, bitmapPaint);
    } finally {
      blurNode.endRecording();
    }

    boolean firstFrame = !hasBlurFrame;
    hasBlurFrame = true;
    if (firstFrame) {
      invalidate();
    }
  }

  @Override
  public void draw(@NonNull Canvas canvas) {
    if (canvas instanceof GlassCaptureCanvas) return;
    super.draw(canvas);
  }

  @Override
  protected void onDraw(@NonNull Canvas canvas) {
    int w = getWidth();
    int h = getHeight();
    if (w <= 0 || h <= 0) return;

    float r = Math.min(cornerRadiusPx, Math.min(w, h) / 2f);

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
      && blurNode != null
      && liveBlur
      && hasBlurFrame
      && canvas.isHardwareAccelerated()) {
      int save = canvas.save();
      canvas.scale(SCALE_FACTOR, SCALE_FACTOR);
      canvas.drawRenderNode(blurNode);
      canvas.restoreToCount(save);
    }

    canvas.drawRoundRect(rectF, r, r, tintPaint);
    if (glowPaint.getShader() != null) {
      canvas.drawRoundRect(rectF, r, r, glowPaint);
    }
    if (sheenPaint.getShader() != null) {
      canvas.drawRoundRect(rectF, r, r, sheenPaint);
    }
  }

  @Override
  protected void dispatchDraw(@NonNull Canvas canvas) {
    super.dispatchDraw(canvas);
    int w = getWidth();
    int h = getHeight();
    if (w <= 0 || h <= 0) return;
    float r = Math.min(cornerRadiusPx, Math.min(w, h) / 2f);
    if (borderPaint.getShader() != null) {
      canvas.drawRoundRect(strokeRectF, r, r, borderPaint);
    }
  }
}
