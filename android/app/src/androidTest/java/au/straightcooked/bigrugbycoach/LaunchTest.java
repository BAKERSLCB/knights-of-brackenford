package au.straightcooked.bigrugbycoach;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNotSame;
import static org.junit.Assert.assertTrue;

import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;
import android.webkit.WebView;

import androidx.lifecycle.Lifecycle;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicReference;

import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class LaunchTest {
    private static final String DEBUG_PACKAGE = "au.straightcooked.bigrugbycoach.test";
    private static final String TITLE = "visible(find('.kh-slots'))";
    private static final String EMPTY_SLOTS = "document.querySelectorAll('.kh-slot').length === 3 && !find('.kh-slot.has-house')";
    private static final String IN_THE_VILLAGE = "visible(find('.kh-village')) && !find('.kh-title')";
    private static final String NO_HOUSE = "!Object.keys(localStorage).some(key => key.startsWith('brackenford-save-'))";
    private static final long UI_TIMEOUT_MS = 60_000;

    private static final String DOM = """
            const find = selector => document.querySelector(selector);
            const visible = node => {
                if (!node || getComputedStyle(node).visibility !== 'visible') return false;
                const box = node.getBoundingClientRect();
                return box.width > 0 && box.height > 0 && box.right > 0 && box.bottom > 0
                    && box.left < innerWidth && box.top < innerHeight;
            };
            const text = selector => {
                const node = find(selector);
                return visible(node) ? node.textContent.trim() : '';
            };
            const click = words => {
                const button = [...document.querySelectorAll('.kh button')].find(node => node.textContent.trim() === words && visible(node));
                if (!button || button.disabled || button.closest('[inert]')
                        || button.getAttribute('aria-disabled') === 'true') return false;
                button.click();
                return true;
            };
            const name = value => {
                const input = find('.kh-found input');
                if (!visible(input)) return false;
                input.value = value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                return input.value === value;
            };
            """;

    @Test
    public void launchesAndCarriesOnWithTheSameHouseAfterActivityRestart() throws Exception {
        Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
        Context target = instrumentation.getTargetContext();
        assertEquals("Run against the sideload debug APK", DEBUG_PACKAGE, target.getPackageName());
        assertTrue("Run on a disposable Android emulator",
                "ranchu".equals(Build.HARDWARE) || "goldfish".equals(Build.HARDWARE));

        Intent launch = target.getPackageManager().getLaunchIntentForPackage(DEBUG_PACKAGE);
        assertNotNull("The debug APK has no launcher activity", launch);
        String house = JSONObject.quote("House " + UUID.randomUUID().toString().substring(0, 8));

        WebView firstView;
        ActivityScenario<MainActivity> first = ActivityScenario.launch(launch);
        try (first) {
            firstView = webView(first);
            waitFor(firstView, "the title", TITLE);
            requireEmptyStorage(firstView);
            assertEquals("All three slots must be empty on the disposable emulator", "true",
                    evaluate(firstView, EMPTY_SLOTS));
            waitFor(firstView, "New house", "click('New house')");
            waitFor(firstView, "the new house's name", "name(" + house + ")");
            requireEmptyStorage(firstView);
            waitFor(firstView, "Move in", "click('Move in')");
            waitFor(firstView, "the village", IN_THE_VILLAGE);

            first.moveToState(Lifecycle.State.CREATED);
            assertEquals("The activity must stop before closing", Lifecycle.State.CREATED, first.getState());
        }
        assertEquals("The first activity must be destroyed", Lifecycle.State.DESTROYED, first.getState());

        try (ActivityScenario<MainActivity> relaunched = ActivityScenario.launch(launch)) {
            WebView secondView = webView(relaunched);
            assertNotSame("Relaunch must use a new WebView", firstView, secondView);
            waitFor(secondView, "the saved house on the relaunched title",
                    TITLE + " && text('.kh-slot.has-house h2') === " + house);
            waitFor(secondView, "Carry on", "click('Carry on')");
            waitFor(secondView, "the village again", IN_THE_VILLAGE);
        }
    }

    private static void requireEmptyStorage(WebView view) throws Exception {
        assertEquals("A house is saved already. Use a fresh disposable emulator.", "true",
                evaluate(view, NO_HOUSE));
    }

    private static WebView webView(ActivityScenario<MainActivity> scenario) {
        AtomicReference<WebView> view = new AtomicReference<>();
        scenario.onActivity(activity -> {
            assertNotNull("Capacitor bridge did not load", activity.getBridge());
            view.set(activity.getBridge().getWebView());
        });
        assertNotNull("Capacitor WebView did not load", view.get());
        return view.get();
    }

    private static void waitFor(WebView view, String step, String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + UI_TIMEOUT_MS;
        String result;
        do {
            result = evaluate(view, expression);
            if ("true".equals(result)) return;
            if (!"false".equals(result) && !"null".equals(result) && result != null) {
                throw new AssertionError(step + " failed in the WebView: " + result);
            }
            SystemClock.sleep(200);
        } while (SystemClock.elapsedRealtime() < deadline);
        String page = evaluate(view, """
                ({ url: location.href, ready: document.readyState, viewport: [innerWidth, innerHeight],
                   title: !!find('.kh-slots'), naming: !!find('.kh-found'), village: !!find('.kh-village'),
                   problem: text('.kh-problem'), rotate: visible(find('.nrl-rotate')) })
                """);
        throw new AssertionError("Timed out waiting for " + step + ". WebView: " + page);
    }

    private static String evaluate(WebView view, String expression) throws Exception {
        CompletableFuture<String> result = new CompletableFuture<>();
        String script = "(() => {" + DOM + "try { return (" + expression
                + "); } catch (error) { return String(error); } })()";
        InstrumentationRegistry.getInstrumentation().runOnMainSync(
                () -> view.evaluateJavascript(script, result::complete));
        try {
            return result.get(10, TimeUnit.SECONDS);
        } catch (TimeoutException error) {
            throw new AssertionError("No JavaScript response from the WebView for " + expression, error);
        }
    }
}
