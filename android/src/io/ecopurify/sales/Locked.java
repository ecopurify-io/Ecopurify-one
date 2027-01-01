package io.ecopurify.sales;

import android.animation.ValueAnimator;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.LinearInterpolator;
import android.widget.*;

/** The page shown while the app is locked: our logo, a fingerprint that is being read, and an Unlock button. */
class Locked extends ScrollView {
    static final int BLUE = 0xff0049ac, INK = 0xff2b3142, SOFT = 0xff5d6579, RED = 0xffc0392b;
    final Print print; final TextView note, head;

    Locked(Context c, Runnable unlock) {
        super(c);
        setBackgroundColor(Color.WHITE); setFillViewport(true); setClickable(true); setVerticalScrollBarEnabled(false);
        LinearLayout l = new LinearLayout(c); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER_HORIZONTAL); l.setPadding(dp(28), 0, dp(28), dp(28));
        // everything that matters stays in the upper half, because the phone's fingerprint box covers the lower half
        int h = getResources().getDisplayMetrics().heightPixels;
        ImageView logo = new ImageView(c); logo.setImageResource(R.mipmap.logo); logo.setAdjustViewBounds(true); logo.setContentDescription("EcoPurify");
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(190), -2); p.topMargin = Math.max(dp(20), h * 7 / 100); l.addView(logo, p);
        print = new Print(c); print.setOnClickListener(v -> unlock.run()); print.setContentDescription("Unlock with fingerprint or face");
        p = new LinearLayout.LayoutParams(dp(148), dp(148)); p.topMargin = dp(22); l.addView(print, p);
        TextView t = head = new TextView(c); t.setText("App locked"); t.setTextSize(20); t.setTextColor(INK); t.setTypeface(Typeface.create("sans-serif-medium", 0)); t.setGravity(Gravity.CENTER);
        p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(12); l.addView(t, p);
        note = new TextView(c); note.setTextSize(15); note.setGravity(Gravity.CENTER); note.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(4); l.addView(note, p);
        l.addView(new View(c), new LinearLayout.LayoutParams(1, dp(24), 1));
        Button b = new Button(c); b.setText("Unlock"); b.setAllCaps(false); b.setTextSize(17); b.setTextColor(Color.WHITE); b.setStateListAnimator(null);
        GradientDrawable g = new GradientDrawable(); g.setColor(BLUE); g.setCornerRadius(dp(14)); b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x40ffffff), g, null));
        b.setOnClickListener(v -> unlock.run()); l.addView(b, new LinearLayout.LayoutParams(-1, dp(54)));
        addView(l, new LayoutParams(-1, -1)); idle();
    }
    int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    void say(String s, int color) { note.setText(s); note.setTextColor(color); }

    void idle() { say("Tap Unlock to open the app", SOFT); print.scan(false); }
    void reading() { say("Use your fingerprint or face", SOFT); print.scan(true); }
    void wrong() { say("Not recognised. Try again", RED); print.wrong(); }
    /** Tick, then fade away to the app behind. */
    void done(Runnable after) {
        head.setText("Unlocked"); say("", BLUE);
        if (!moving()) { after.run(); return; }
        print.tick();
        animate().alpha(0).setStartDelay(420).setDuration(200).withEndAction(after).start();
    }
    /** Respects phones where animations are switched off. */
    static boolean moving() { return Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled(); }

    static class Print extends View {
        final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG), fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Path ridges = new Path(), tick = new Path(), part = new Path(), disc = new Path(); final PathMeasure tickLen = new PathMeasure();
        ValueAnimator loop, once; float at, ok; boolean on, bad;
        final Runnable calm = () -> { bad = false; invalidate(); };

        Print(Context c) {
            super(c);
            line.setStyle(Paint.Style.STROKE); line.setStrokeCap(Paint.Cap.ROUND); line.setStrokeJoin(Paint.Join.ROUND);
            // drawn on a 100 x 100 square; each ridge is an arch whose two legs end at different heights
            arch(5.5f, 20, 13); arch(12.5f, 15, 21); arch(19.5f, 19, 14); arch(26.5f, 8, 13);
            ridges.addArc(new RectF(50 - 33, 47 - 33, 50 + 33, 47 + 33), 218, 104);
            tick.moveTo(33, 51); tick.lineTo(45, 63); tick.lineTo(68, 38); tickLen.setPath(tick, false);
            disc.addCircle(50, 50, 42, Path.Direction.CW);
        }
        void arch(float r, float left, float right) {
            float y = 47;
            ridges.moveTo(50 - r - left * .10f, y + left); ridges.quadTo(50 - r, y + left * .5f, 50 - r, y);
            ridges.arcTo(new RectF(50 - r, y - r, 50 + r, y + r), 180, 180);
            ridges.quadTo(50 + r, y + right * .5f, 50 + r - right * .10f, y + right);
        }
        void scan(boolean go) {
            on = go; bad = false; ok = 0; removeCallbacks(calm); stop();
            if (go && moving() && isAttachedToWindow()) {
                loop = ValueAnimator.ofFloat(0, 1); loop.setDuration(2400); loop.setRepeatCount(ValueAnimator.INFINITE); loop.setInterpolator(new LinearInterpolator());
                loop.addUpdateListener(a -> { at = (float) a.getAnimatedValue(); invalidate(); }); loop.start();
            }
            invalidate();
        }
        void wrong() {
            bad = true; invalidate(); removeCallbacks(calm); postDelayed(calm, 900);
            if (moving()) { setTranslationX(0); android.animation.ObjectAnimator.ofFloat(this, "translationX", 0, -14, 12, -9, 6, -3, 0).setDuration(380).start(); }
        }
        void tick() {
            stop(); removeCallbacks(calm); bad = false; once = ValueAnimator.ofFloat(0, 1); once.setDuration(340); once.setInterpolator(new DecelerateInterpolator());
            once.addUpdateListener(a -> { ok = (float) a.getAnimatedValue(); invalidate(); }); once.start();
        }
        void stop() { if (loop != null) { loop.cancel(); loop = null; } if (once != null) { once.cancel(); once = null; } }
        @Override protected void onAttachedToWindow() { super.onAttachedToWindow(); if (on) scan(true); }
        @Override protected void onDetachedFromWindow() { stop(); removeCallbacks(calm); super.onDetachedFromWindow(); }
        /** No drawing work while the app is in the background. */
        @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(v); if (loop != null) { if (v == VISIBLE) loop.resume(); else loop.pause(); } }

        @Override protected void onDraw(Canvas c) {
            float s = getWidth() / 100f; c.scale(s, s);
            int ink = bad ? RED : BLUE; boolean live = loop != null && ok == 0;
            if (live && !bad) { // a soft ring moves outwards
                fill.setStyle(Paint.Style.STROKE); fill.setStrokeWidth(1.4f); fill.setColor(ink); fill.setAlpha((int) (70 * (1 - at))); c.drawCircle(50, 50, 42 + 7 * at, fill); fill.setStyle(Paint.Style.FILL);
            }
            fill.setColor(bad ? 0xfffbeceb : 0xffeaf2fd); c.drawCircle(50, 50, 42, fill);
            line.setStrokeWidth(3.1f);
            if (!live || bad) { line.setColor(ink); c.drawPath(ridges, line); }
            else { // the blue follows a line down the finger and back up
                float w = at < .5f ? at * 2 : 2 - at * 2; w = w * w * (3 - 2 * w); float y = 12 + 60 * w;
                line.setColor(0xffa9c4e8); c.drawPath(ridges, line);
                c.save(); c.clipRect(0, 0, 100, y); line.setColor(ink); c.drawPath(ridges, line); c.restore();
                c.save(); c.clipPath(disc); fill.setColor(ink); fill.setAlpha(28); c.drawRect(0, y - 5, 100, y, fill); fill.setAlpha(210); c.drawRect(0, y - .6f, 100, y + .6f, fill); c.restore();
            }
            if (ok > 0) {
                fill.setColor(BLUE); c.drawCircle(50, 50, 42 * Math.min(1, ok * 1.6f), fill);
                float k = Math.max(0, (ok - .35f) / .65f); part.reset(); tickLen.getSegment(0, tickLen.getLength() * k, part, true);
                line.setColor(Color.WHITE); line.setStrokeWidth(6); if (k > 0) c.drawPath(part, line);
            }
        }
    }
}
