package cl.taller.tcg;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

/**
 * Muestra el juego guardado en assets/web. Se sirve desde un origen fijo
 * (https://taller.local) para que los mazos guardados se conserven.
 */
public class Principal extends Activity {
    private static final String ORIGEN = "taller.local";
    private static final int ELEGIR_ARCHIVO = 1;
    private ValueCallback<Uri[]> archivo;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        WebView vista = new WebView(this);
        WebSettings ajustes = vista.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setDatabaseEnabled(true);
        ajustes.setMediaPlaybackRequiresUserGesture(false);
        vista.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
                Uri u = pedido.getUrl();
                return ORIGEN.equals(u.getHost()) ? servir(u.getPath()) : null;
            }

            // Sin @Override: este método llegó en Android 7 y se compila contra el SDK 23.
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
                return !ORIGEN.equals(pedido.getUrl().getHost());
            }
        });
        vista.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> respuesta, FileChooserParams datos) {
                if (archivo != null) archivo.onReceiveValue(null);
                archivo = respuesta;
                try {
                    startActivityForResult(datos.createIntent(), ELEGIR_ARCHIVO);
                } catch (ActivityNotFoundException e) {
                    archivo = null;
                    return false;
                }
                return true;
            }
        });
        // Solo se cargan páginas de la propia app, así que nadie más alcanza este puente.
        vista.addJavascriptInterface(new Respaldo(), "AndroidRespaldo");
        setContentView(vista);
        vista.loadUrl("https://" + ORIGEN + "/index.html");
    }

    /**
     * Copia del avance en la carpeta Descargas: sigue ahí aunque se desinstale la app.
     * Android 10 o posterior, sin pedir permisos. La primera vez crea el archivo y luego lo reescribe.
     */
    private class Respaldo {
        @JavascriptInterface
        public synchronized boolean guardar(String json) {
            if (Build.VERSION.SDK_INT < 29) return false;
            SharedPreferences ajustes = getSharedPreferences("respaldo", MODE_PRIVATE);
            String anterior = ajustes.getString("uri", null);
            if (anterior != null && escribir(Uri.parse(anterior), json)) return true;
            ContentValues datos = new ContentValues();
            datos.put("_display_name", "tcg-simulator-respaldo.json");
            datos.put("mime_type", "application/json");
            datos.put("relative_path", "Download");
            try {
                Uri nuevo = getContentResolver().insert(Uri.parse("content://media/external/downloads"), datos);
                if (nuevo == null || !escribir(nuevo, json)) return false;
                ajustes.edit().putString("uri", nuevo.toString()).apply();
                return true;
            } catch (RuntimeException e) {
                return false;
            }
        }

        private boolean escribir(Uri destino, String json) {
            try (OutputStream salida = getContentResolver().openOutputStream(destino, "wt")) {
                if (salida == null) return false;
                salida.write(json.getBytes("UTF-8"));
                return true;
            } catch (IOException | RuntimeException e) {
                return false;
            }
        }
    }

    private WebResourceResponse servir(String ruta) {
        String nombre = ruta.equals("/") ? "index.html" : ruta.substring(1);
        String tipo = nombre.endsWith(".js") ? "text/javascript" : nombre.endsWith(".css") ? "text/css"
                : nombre.endsWith(".html") ? "text/html" : nombre.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
        try {
            return new WebResourceResponse(tipo, "UTF-8", getAssets().open("web/" + nombre));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "No encontrado", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent datos) {
        if (pedido != ELEGIR_ARCHIVO || archivo == null) return;
        archivo.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, datos));
        archivo = null;
    }

    /* El botón Atrás deja la partida como está en vez de cerrarla. */
    @Override
    public void onBackPressed() {
        moveTaskToBack(true);
    }
}
