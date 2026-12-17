package com.kaium.hudauni;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.GetPhoneNumberHintIntentRequest;
import com.google.android.gms.auth.api.identity.Identity;

/**
 * ফোনে থাকা মোবাইল নম্বর এক ট্যাপে বাছাইয়ের সুবিধা (Google Phone Number Hint)।
 * ব্যর্থ হলে JS কোড নম্বর টাইপ করার ফর্মে ফিরে যাবে।
 */
@CapacitorPlugin(name = "PhoneHint")
public class PhoneHintPlugin extends Plugin {

    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall pendingCall;

    @Override
    public void load() {
        try {
            launcher = getActivity().registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(),
                result -> {
                    PluginCall call = pendingCall;
                    pendingCall = null;
                    if (call == null) return;
                    try {
                        String phone = Identity.getSignInClient(getActivity())
                            .getPhoneNumberFromIntent(result.getData());
                        JSObject ret = new JSObject();
                        ret.put("phone", phone);
                        call.resolve(ret);
                    } catch (Exception e) {
                        call.reject("কোনো নম্বর বাছাই করা হয়নি");
                    }
                }
            );
        } catch (Exception e) {
            launcher = null;
        }
    }

    @PluginMethod
    public void getPhoneNumber(final PluginCall call) {
        if (launcher == null) {
            call.reject("এই ফোনে নম্বর বাছাই সম্ভব নয়");
            return;
        }
        pendingCall = call;
        GetPhoneNumberHintIntentRequest request = GetPhoneNumberHintIntentRequest.builder().build();
        Identity.getSignInClient(getActivity())
            .getPhoneNumberHintIntent(request)
            .addOnSuccessListener(pendingIntent -> {
                try {
                    launcher.launch(new IntentSenderRequest.Builder(pendingIntent.getIntentSender()).build());
                } catch (Exception e) {
                    pendingCall = null;
                    call.reject("নম্বর বাছাই খোলা যায়নি");
                }
            })
            .addOnFailureListener(e -> {
                pendingCall = null;
                call.reject("এই ফোনে নম্বর বাছাই সম্ভব নয়");
            });
    }
}
