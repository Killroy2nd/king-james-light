// [PHONE APP: THE VOICE OF THE PHONE]
// Reads aloud with the voices that are on the phone and tells the page which word is spoken.
// This app itself has no internet. Some voices of the phone do need it: they are listed as such,
// and they speak only when the person chooses one.
//   [SECTION: VOICES]  [SECTION: SPEAK]  [SECTION: SOUND FILE]  [SECTION: HOW IT GOES]
package __PACKAGE__;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Bundle;  //@ audiofile
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;  //@ audiofile
import java.io.File;  //@ audiofile
import java.io.IOException;  //@ audiofile
import java.nio.file.Files;  //@ audiofile
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

class Voice extends UtteranceProgressListener {
    private final Context context;
    private final Device page;
    private final AudioManager sound;
    private final AudioFocusRequest hold;
    private volatile TextToSpeech tts;
    private volatile boolean ready;
    volatile boolean mayHaveChanged;            // the person was in the phone's voice settings

    Voice(Context context, Device page) {
        this.context = context;
        this.page = page;
        sound = context.getSystemService(AudioManager.class);
        hold = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(speech())
            .setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(how -> { if (how < 0) page.pauseReading(); }).build();
        begin();
    }

    private static AudioAttributes speech() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    private void begin() {
        ready = false;
        tts = new TextToSpeech(context, how -> {
            ready = how == TextToSpeech.SUCCESS;
            if (ready) tts.setAudioAttributes(speech());
            page.voicesReady();
        });
        tts.setOnUtteranceProgressListener(this);
    }

    void close() { holdSound(false); tts.shutdown(); }
    void stop() { tts.stop(); }

    /** Back from the phone's voice settings: another engine or new voices */
    void lookAgain() {
        if (!mayHaveChanged) return;
        mayHaveChanged = false;
        tts.shutdown();
        begin();
    }

    void holdSound(boolean on) { if (on) sound.requestAudioFocus(hold); else sound.abandonAudioFocusRequest(hold); }

    // [SECTION: VOICES]
    private Set<android.speech.tts.Voice> voices() {
        Set<android.speech.tts.Voice> all = null;
        try { if (ready) all = tts.getVoices(); } catch (RuntimeException e) { /* some engines answer badly: no list */ }
        return all == null ? new HashSet<>() : all;
    }

    /** [{ name, lang, localService, quality, default }], like the voices of a browser. quality: 100 to 500. localService: works without internet */
    String list() {
        JSONArray out = new JSONArray();
        android.speech.tts.Voice first = null;
        try { if (ready) first = tts.getDefaultVoice(); } catch (RuntimeException e) { /* then none is the usual one */ }
        for (android.speech.tts.Voice v : voices()) {
            if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            try {
                out.put(new JSONObject().put("name", v.getName()).put("lang", v.getLocale().toLanguageTag())
                    .put("localService", !v.isNetworkConnectionRequired()).put("quality", v.getQuality()).put("default", first != null && v.getName().equals(first.getName())));
            } catch (JSONException e) { /* leave this one out */ }
        }
        return out.toString();
    }

    private void choose(String lang, String name) {
        for (android.speech.tts.Voice v : voices()) if (v.getName().equals(name)) { tts.setVoice(v); return; }
        tts.setLanguage(Locale.forLanguageTag(lang));
    }

    // [SECTION: SPEAK]
    void speak(int number, String text, String lang, float rate, float pitch, String name) {
        if (!ready) { page.answer(number, "failed", ""); return; }
        choose(lang, name);
        tts.setSpeechRate(rate);
        tts.setPitch(pitch);
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "say-" + number) != TextToSpeech.SUCCESS) page.answer(number, "failed", "");
    }

//@begin audiofile
    // [SECTION: SOUND FILE]
    private File file(int number) { return new File(context.getCacheDir(), "verse-" + number + ".wav"); }

    void toFile(int number, String text) {
        if (!ready) { page.answer(number, "failed", ""); return; }
        choose("en-US", "");
        tts.setSpeechRate(1);
        tts.setPitch(1);
        if (tts.synthesizeToFile(text, new Bundle(), file(number), "file-" + number) != TextToSpeech.SUCCESS) page.answer(number, "failed", "");
    }

    private void fileDone(int number) {
        File f = file(number);
        try { page.answer(number, "done", Base64.encodeToString(Files.readAllBytes(f.toPath()), Base64.NO_WRAP)); }
        catch (IOException e) { page.answer(number, "failed", ""); }
        f.delete();
    }
//@end

    // [SECTION: HOW IT GOES]   the phone tells. id is "say-12" or "file-12"
    private static int numberOf(String id) { return Integer.parseInt(id.substring(id.indexOf('-') + 1)); }
    @Override public void onStart(String id) { if (id.startsWith("say")) page.answer(numberOf(id), "start", ""); }
    @Override public void onError(String id) { page.answer(numberOf(id), "failed", ""); }
    @Override public void onError(String id, int code) { onError(id); }

    /** The voice says the letters from..to now */
    @Override public void onRangeStart(String id, int from, int to, int frame) {
        if (id.startsWith("say")) page.answer(numberOf(id), "word", from + "-" + to);
    }

    @Override public void onDone(String id) {
        if (id.startsWith("say")) { page.answer(numberOf(id), "end", ""); return; }
        fileDone(numberOf(id));  //@ audiofile
    }
}
