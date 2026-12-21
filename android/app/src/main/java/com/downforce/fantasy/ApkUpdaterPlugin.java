package com.downforce.fantasy;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;

/**
 * Native Android in-app APK updater for DOWNFORCE.
 *
 * Downloads the release APK over HTTPS into the app's private cache
 * directory, verifies its SHA-256 digest natively (avoiding WebView CORS
 * limits), emits live progress events to JS, and launches the Android
 * system package installer via FileProvider — never opening a browser
 * or GitHub webpage.
 */
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {
    private static final int CONNECT_TIMEOUT_MS = 15_000;
    private static final int READ_TIMEOUT_MS = 60_000;
    private static final int MAX_REDIRECTS = 5;
    private static final int BUFFER_SIZE = 16 * 1024;
    private static final Pattern SHA256_PATTERN = Pattern.compile("^[0-9a-fA-F]{64}$");

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean downloadInFlight = false;

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("allowed", hasInstallPermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                Intent intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
                return;
            } catch (Exception e) {
                call.reject("Could not open install permission settings: " + e.getMessage());
                return;
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String urlString = call.getString("url");
        String expectedSha256 = call.getString("sha256");

        if (urlString == null || urlString.trim().isEmpty()) {
            call.reject("Missing update URL.", "INVALID_URL");
            return;
        }
        if (!isAllowedUpdateUrl(urlString)) {
            call.reject("Update URL must be an HTTPS GitHub release URL.", "INVALID_URL");
            return;
        }
        if (expectedSha256 == null || !SHA256_PATTERN.matcher(expectedSha256.trim()).matches()) {
            call.reject("Missing or invalid SHA-256 checksum.", "INVALID_HASH");
            return;
        }
        if (!hasInstallPermission()) {
            call.reject("Allow installing unknown apps for DOWNFORCE to continue.", "INSTALL_PERMISSION_REQUIRED");
            return;
        }
        if (downloadInFlight) {
            call.reject("An update download is already in progress.", "ALREADY_DOWNLOADING");
            return;
        }

        final String targetHash = expectedSha256.trim().toLowerCase(Locale.US);
        final String requestedUrl = urlString.trim();
        downloadInFlight = true;

        executor.execute(() -> {
            File apkFile = null;
            HttpURLConnection conn = null;
            try {
                Context context = getContext();
                File updatesDir = new File(context.getCacheDir(), "updates");
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    throw new IllegalStateException("Could not create updates cache directory.");
                }
                cleanOldApks(updatesDir);

                conn = openHttpsWithRedirects(requestedUrl);
                int statusCode = conn.getResponseCode();
                if (statusCode < 200 || statusCode >= 300) {
                    throw new IllegalStateException("Download failed with HTTP " + statusCode);
                }

                long totalBytes = conn.getContentLengthLong();
                apkFile = new File(updatesDir, "downforce-update.apk");

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                byte[] buffer = new byte[BUFFER_SIZE];
                long downloaded = 0L;
                int lastPercent = -1;
                long lastEmitMs = 0L;

                emitProgress("downloading", 0, 0L, totalBytes);

                try (
                    InputStream in = new BufferedInputStream(conn.getInputStream());
                    FileOutputStream out = new FileOutputStream(apkFile)
                ) {
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (Thread.currentThread().isInterrupted()) {
                            throw new InterruptedException("Download cancelled.");
                        }
                        out.write(buffer, 0, read);
                        digest.update(buffer, 0, read);
                        downloaded += read;

                        int percent = totalBytes > 0 ? (int) Math.min(100, (downloaded * 100L) / totalBytes) : -1;
                        long now = System.currentTimeMillis();
                        if (percent != lastPercent || now - lastEmitMs >= 250) {
                            lastPercent = percent;
                            lastEmitMs = now;
                            emitProgress("downloading", percent, downloaded, totalBytes);
                        }
                    }
                    out.flush();
                }

                emitProgress("verifying", 100, downloaded, totalBytes > 0 ? totalBytes : downloaded);

                String actualHash = bytesToHex(digest.digest());
                if (!constantTimeEquals(actualHash, targetHash)) {
                    safeDelete(apkFile);
                    call.reject("Downloaded APK failed SHA-256 verification.", "HASH_MISMATCH");
                    return;
                }

                emitProgress("installing", 100, downloaded, totalBytes > 0 ? totalBytes : downloaded);
                launchInstaller(context, apkFile);

                JSObject result = new JSObject();
                result.put("ok", true);
                call.resolve(result);
            } catch (Exception e) {
                safeDelete(apkFile);
                call.reject(e.getMessage() != null ? e.getMessage() : "Update failed.", "DOWNLOAD_FAILED");
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
                downloadInFlight = false;
            }
        });
    }

    private boolean hasInstallPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return getContext().getPackageManager().canRequestPackageInstalls();
        }
        return true;
    }

    private void launchInstaller(Context context, File apkFile) {
        Uri apkUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            apkFile
        );
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(intent);
    }

    private HttpURLConnection openHttpsWithRedirects(String urlString) throws Exception {
        String current = urlString;
        for (int i = 0; i <= MAX_REDIRECTS; i++) {
            if (!isAllowedUpdateUrl(current)) {
                throw new SecurityException("Blocked redirect to untrusted host.");
            }
            URL url = new URL(current);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream");
            conn.setRequestProperty("User-Agent", "Downforce-Android-Updater");

            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM
                || code == HttpURLConnection.HTTP_MOVED_TEMP
                || code == HttpURLConnection.HTTP_SEE_OTHER
                || code == 307
                || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.trim().isEmpty()) {
                    throw new IllegalStateException("Redirect missing Location header.");
                }
                current = new URL(url, location).toString();
                continue;
            }
            return conn;
        }
        throw new IllegalStateException("Too many redirects while downloading update.");
    }

    private static boolean isAllowedUpdateUrl(String rawUrl) {
        try {
            URL parsed = new URL(rawUrl);
            if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                return false;
            }
            String host = parsed.getHost() != null ? parsed.getHost().toLowerCase(Locale.US) : "";
            return host.equals("github.com")
                || host.equals("objects.githubusercontent.com")
                || host.equals("release-assets.githubusercontent.com")
                || host.endsWith(".githubusercontent.com");
        } catch (Exception e) {
            return false;
        }
    }

    private void emitProgress(String phase, int percent, long downloadedBytes, long totalBytes) {
        JSObject data = new JSObject();
        data.put("phase", phase);
        data.put("percent", percent);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", data);
    }

    private static void cleanOldApks(File dir) {
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            if (f.isFile() && f.getName().endsWith(".apk")) {
                safeDelete(f);
            }
        }
    }

    private static void safeDelete(File file) {
        if (file != null && file.exists()) {
            // Best-effort cleanup of temp/failed APK.
            //noinspection ResultOfMethodCallIgnored
            file.delete();
        }
    }

    private static String bytesToHex(byte[] bytes) {
        char[] hex = new char[bytes.length * 2];
        final char[] alphabet = "0123456789abcdef".toCharArray();
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            hex[i * 2] = alphabet[v >>> 4];
            hex[i * 2 + 1] = alphabet[v & 0x0F];
        }
        return new String(hex);
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a.length() != b.length()) return false;
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            diff |= a.charAt(i) ^ b.charAt(i);
        }
        return diff == 0;
    }
}
