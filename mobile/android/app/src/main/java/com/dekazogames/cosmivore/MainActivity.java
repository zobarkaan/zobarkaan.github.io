package com.dekazogames.cosmivore;

import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Geri tuşunu oyuna sor: duraklatır, menüye döner; menüdeyken uygulamadan çıkar.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("window.__back ? window.__back() : 'exit'", r -> {
                    if (r != null && r.contains("exit")) finish();
                });
            }
        });
    }
}
